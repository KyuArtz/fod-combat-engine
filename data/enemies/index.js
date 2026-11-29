// Enemy definition registry, keyed by enemy id.
// Shape: { id, name, stats, capabilities?, mastery?, skillSet?, aiPolicy?, passive?, targetSelection? }.
// Add content with: require("./data/enemies").register("id", definition)
module.exports = require("../../core/registry").createRegistry("Enemy");
