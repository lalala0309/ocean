// =====================================================
// HELP CENTER ROUTES
// =====================================================

export const HELP_BASE_PATH = "/help";

export const DEFAULT_HELP_SLUG = "about";

// =====================================================
// BUILD DOCUMENT PATH
// =====================================================

export function getHelpPath(slug, sectionId) {
    const pathname = `${HELP_BASE_PATH}/${slug}`;

    return sectionId
        ? `${pathname}#${sectionId}`
        : pathname;
}

// =====================================================
// SHARED DOCUMENT LINKS
// =====================================================

export const HELP_LINKS = Object.freeze({
    home: HELP_BASE_PATH,

    about: getHelpPath("about"),

    guide: getHelpPath("guide"),

    booking: getHelpPath("guide", "booking"),

    payment: getHelpPath("guide", "payment"),

    tracking: getHelpPath("guide", "tracking"),

    completion: getHelpPath("guide", "completion"),

    review: getHelpPath("guide", "review"),

    terms: getHelpPath("terms"),

    regulations: getHelpPath("regulations"),

    privacy: getHelpPath("privacy"),

    cancellationRefund: getHelpPath("cancellation-refund"),

    complaints: getHelpPath("regulations", "complaints"),

    reputation: getHelpPath("terms", "reputation"),

    accountDeletion: getHelpPath("privacy", "account-deletion"),

    faq: getHelpPath("faq"),
});