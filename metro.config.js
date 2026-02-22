const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
    stream: false,
    buffer: false,
    events: false,
    path: false,
    process: false,
    fs: false,
    crypto: false,
    zlib: false,
    util: false,
    http: false,
    https: false,
    url: false,
    os: false,
};

module.exports = config;
