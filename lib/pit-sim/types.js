'use strict';
// Doot Games · MIT · see public/doot-LICENSE.txt.
/**
 * Shared types for the Pit Party simulation. Pure data; no Three.js, no Vue.
 */
function emptyInput() {
    return { steer: 0, gas: 0, brake: 0, drift: 0, itemQueued: false };
}
module.exports = {emptyInput};
