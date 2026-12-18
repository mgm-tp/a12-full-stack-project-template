/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

/**
 * The user profile has an address of its own, `/profile`, and is open while the address is `/profile`.
 *
 * The A12 client does not route by address, so the profile follows the address itself: through `popstate` for Back and
 * Forward, and through `openProfile` and `closeProfile` for its own changes. A reload and a Keycloak action (e.g. change
 * password) come back to `/profile` through the login callback (see ../uaa/useOidcLogin.ts), so the profile is open again
 * and shows the result of the action.
 *
 * The profile works for every authentication type and does not depend on Keycloak: everything Keycloak specific lives
 * in ../uaa. With the local authentication type (local-auth variant) the profile is read-only and offers no identity
 * provider actions.
 */

export const PROFILE_PATH = "/profile";

type Listener = () => void;

const listeners = new Set<Listener>();

/** Whether `openProfile` added the history entry of the profile, so that closing can go back to the previous page. */
let openedInApp = false;

function notify(): void {
    listeners.forEach((listener) => listener());
}

/** Subscribes to changes of the address, for `useSyncExternalStore`. */
export function subscribeProfileRoute(listener: Listener): () => void {
    if (listeners.size === 0) {
        globalThis.addEventListener("popstate", notify);
    }
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
            globalThis.removeEventListener("popstate", notify);
        }
    };
}

/** Whether the profile is open, i.e. the address is the profile's, for `useSyncExternalStore`. */
export function isProfileRoute(): boolean {
    return globalThis.location.pathname === PROFILE_PATH;
}

export function openProfile(): void {
    if (isProfileRoute()) {
        return;
    }
    globalThis.history.pushState(globalThis.history.state, "", PROFILE_PATH);
    openedInApp = true;
    notify();
}

/**
 * Goes back to the page the profile was opened from. Opened by its address, e.g. after a reload, there is no such page
 * in the application, so the profile is replaced with the start page.
 */
export function closeProfile(): void {
    if (!isProfileRoute()) {
        return;
    }
    if (openedInApp) {
        openedInApp = false;
        // popstate notifies the listeners
        globalThis.history.back();
        return;
    }
    globalThis.history.replaceState(globalThis.history.state, "", "/");
    notify();
}
