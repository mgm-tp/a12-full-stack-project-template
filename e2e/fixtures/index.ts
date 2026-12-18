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

import { test as base, expect, type Page, type BrowserContext } from "@playwright/test";

import type { TestUsername } from "../types";
import { getUserAuthStorageStatePath } from "../utils/files";

type TestFixtures = {
    getPageAs: (userName: TestUsername) => Promise<Page>;
};

export const test = base.extend<TestFixtures>({
    getPageAs: [
        async ({ browser }, use) => {
            const contexts: BrowserContext[] = [];

            await use(async (username) => {
                const context = await browser.newContext({ storageState: getUserAuthStorageStatePath(username) });
                contexts.push(context);
                return context.newPage();
            });

            await Promise.allSettled(
                contexts.map(async (context) => {
                    try {
                        await context.close();
                    } catch (error) {
                        // eslint-disable-next-line no-console
                        console.warn("Failed to close browser context:", error);
                    }
                })
            );
        },
        { scope: "test" }
    ]
});

export { expect, type Page };
