window.portfolioI18n = {
    text(message) {
        if (document.documentElement.lang === 'en') {
            return window.portfolioEnglish[message];
        }
        return message;
    }
};
