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

import { expect, test, type Page } from "../../fixtures";
import { LoginFormLocators, TestID } from "../../types/testIds";

const KEYCLOAK_TIMEOUT = 30_000;
const PASSWORD = "A12PT-selfservice1";
const NEW_PASSWORD = "A12PT-selfservice2";
const PROFILE_PATH = "/profile";

async function openProfile(page: Page, username: string) {
    await page.getByTestId(TestID.HEADER_TRIGGER_TEXT).filter({ hasText: username }).click();
    await page.getByTestId(TestID.POPUP_MENU).getByRole("button", { name: "Profile" }).click();
    const profile = page.getByTestId(TestID.MODAL_OVERLAY_CONTENT);
    await expect(profile).toBeVisible();
    expect(pathOf(page)).toBe(PROFILE_PATH);
    return profile;
}

async function expectBackInProfile(page: Page, message: string) {
    const profile = page.getByTestId(TestID.MODAL_OVERLAY_CONTENT);
    await expect(profile.getByText(message)).toBeVisible({ timeout: KEYCLOAK_TIMEOUT });
    // the callback restored the profile's address without Keycloak's parameters
    const url = new URL(page.url());
    expect(url.pathname).toBe(PROFILE_PATH);
    expect(url.searchParams.has("state")).toBe(false);
    expect(url.searchParams.has("code")).toBe(false);
    return profile;
}

async function expectLoggedIn(page: Page, username: string) {
    await expect(page.getByTestId(TestID.HEADER_TRIGGER_TEXT).filter({ hasText: username })).toBeVisible({
        timeout: KEYCLOAK_TIMEOUT
    });
}

function pathOf(page: Page): string {
    return new URL(page.url()).pathname;
}

test.describe("User profile and self-service", () => {
    test("register, update profile and change password", async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const username = `selfservice-${Date.now()}`;

        await test.step("should offer registration but no password recovery on the login page", async () => {
            // forgotten-password recovery needs SMTP, which is not configured
            await page.goto("/");
            await expect(page.locator(LoginFormLocators.USERNAME)).toBeVisible({ timeout: KEYCLOAK_TIMEOUT });
            await expect(page.getByRole("link", { name: "Forgot Password?" })).toHaveCount(0);
        });

        await test.step("should register a new user and log them in", async () => {
            await page.getByRole("link", { name: "Register" }).click();
            await page.fill("#username", username);
            await page.fill("#email", `${username}@example.com`);
            await page.fill("#firstName", "Self");
            await page.fill("#lastName", "Service");
            await page.fill("#password", PASSWORD);
            await page.fill("#password-confirm", PASSWORD);
            await page.getByRole("button", { name: "Register" }).click();
            await expectLoggedIn(page, username);
        });

        await test.step("should show the user in the profile and close it with Back", async () => {
            const profile = await openProfile(page, username);
            await expect(profile.getByText("Self", { exact: true })).toBeVisible();
            await page.goBack();
            await expect(page.getByTestId(TestID.MODAL_OVERLAY_CONTENT)).toHaveCount(0);
            expect(pathOf(page)).toBe("/");
        });

        await test.step("should update the profile at Keycloak and return to the open profile", async () => {
            let profile = await openProfile(page, username);
            await profile.getByRole("button", { name: "Edit at identity provider" }).click();
            await page.fill("#firstName", "Changed");
            await page.locator("[type=submit]").first().click();
            profile = await expectBackInProfile(page, "Your profile has been updated.");
            await expect(profile.getByText("Changed", { exact: true })).toBeVisible();
        });

        await test.step("should change the password at Keycloak and return to the open profile", async () => {
            const profile = page.getByTestId(TestID.MODAL_OVERLAY_CONTENT);
            await profile.getByRole("button", { name: "Change password" }).click();
            await page.fill("#password-new", NEW_PASSWORD);
            await page.fill("#password-confirm", NEW_PASSWORD);
            await page.locator("[type=submit]").first().click();
            await expectBackInProfile(page, "Your password has been changed.");
        });

        await test.step("should keep the profile open after a reload", async () => {
            await page.reload();
            await expectLoggedIn(page, username);
            await expect(page.getByTestId(TestID.MODAL_OVERLAY_CONTENT)).toBeVisible();
            expect(pathOf(page)).toBe(PROFILE_PATH);
        });

        await test.step("should go to the start page on close and stay closed after a reload", async () => {
            await page.getByRole("dialog", { name: "Profile" }).getByRole("button", { name: "Close" }).click();
            await expect(page.getByTestId(TestID.MODAL_OVERLAY_CONTENT)).toHaveCount(0);
            expect(pathOf(page)).toBe("/");
            await page.reload();
            await expectLoggedIn(page, username);
            await expect(page.getByTestId(TestID.MODAL_OVERLAY_CONTENT)).toHaveCount(0);
        });

        await test.step("should not offer account deletion", async () => {
            // with username based document ownership, a user registering the same username again would see the
            // deleted user's documents
            const profile = await openProfile(page, username);
            await expect(profile.getByText("General information")).toBeVisible();
            await expect(profile.getByRole("button", { name: "Delete account" })).toHaveCount(0);
        });

        await context.close();
    });
});
