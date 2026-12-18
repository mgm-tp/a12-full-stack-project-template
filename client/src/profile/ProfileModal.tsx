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

import { type ReactElement, useSyncExternalStore } from "react";

import { ActionContentbox, ContentBoxElements, ModalOverlay } from "@com.mgmtp.a12.widgets/widgets-core";
import { UaaProfile } from "@com.mgmtp.a12.uaa/uaa-profile-client";

import { RESOURCE_KEYS, useLocalizer } from "../localization";

import { closeProfile, isProfileRoute, subscribeProfileRoute } from "./profileState";

const PROFILE_TITLE_ID = "user-profile-title";

/** Maximum width of the profile modal in pixels. */
const PROFILE_MODAL_MAX_WIDTH = 720;

function useProfileOpen(): boolean {
    return useSyncExternalStore(subscribeProfileRoute, isProfileRoute);
}

/**
 * The user profile in a modal, open at `/profile` (see profileState.ts). Rendered next to the layout, so that it outlives
 * the user menu.
 */
export function ProfileModal(): ReactElement | null {
    const open = useProfileOpen();
    const localizer = useLocalizer();

    if (!open) {
        return null;
    }

    return (
        <ModalOverlay
            onClose={closeProfile}
            maxWidth={PROFILE_MODAL_MAX_WIDTH}
            containerAttributes={{ "aria-labelledby": PROFILE_TITLE_ID }}>
            <ActionContentbox
                headingElements={
                    <ContentBoxElements.Title
                        id={PROFILE_TITLE_ID}
                        ariaLevel={1}
                        text={localizer(RESOURCE_KEYS.application.profile.title)}
                    />
                }
                headingButtons={<ContentBoxElements.CloseButton onClick={closeProfile} />}>
                <UaaProfile />
            </ActionContentbox>
        </ModalOverlay>
    );
}
