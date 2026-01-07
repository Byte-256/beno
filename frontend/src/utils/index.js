const pageUrlMapping = {
    Home: '/',
    CreateMeeting: '/create-meeting',
    MeetingHistory: '/history',
    Members: '/members',
    NegotiationProgress: '/negotiation',
};

export function createPageUrl(pageName) {
    return pageUrlMapping[pageName] || '/';
}

export function combineDateTime(datePart, timePart) {
    if (!datePart && !timePart) return '';
    if (!datePart) {
        const today = new Date();
        datePart = today.toISOString().split('T')[0];
    }
    if (!timePart) {
        timePart = '00:00';
    }
    return `${datePart}T${timePart}`;
}
