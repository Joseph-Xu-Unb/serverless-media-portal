const USER_HASH_FORMAT = /^\$2a\$10\$yGsdhh0HUIWMoECia9IcLe[./A-Za-z0-9]{31}$/;

module.exports = hash => typeof hash === "string" && USER_HASH_FORMAT.test(hash);
