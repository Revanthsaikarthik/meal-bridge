const REGISTRATION_DRAFT_KEY = "mealBridge.registrationDraft";

export const getRegistrationDraft = () => {
    try {
        const rawValue = window.localStorage.getItem(REGISTRATION_DRAFT_KEY);
        return rawValue ? JSON.parse(rawValue) : null;
    } catch (error) {
        return null;
    }
};

export const saveRegistrationDraft = (draft) => {
    try {
        window.localStorage.setItem(REGISTRATION_DRAFT_KEY, JSON.stringify(draft));
    } catch (error) {
        // Ignore storage failures so registration still works in private or restricted modes.
    }
};

export const clearRegistrationDraft = () => {
    try {
        window.localStorage.removeItem(REGISTRATION_DRAFT_KEY);
    } catch (error) {
        // Ignore storage failures.
    }
};
