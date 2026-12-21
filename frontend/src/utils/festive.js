// Christmas & New Year look on the home page: snow on the banner, holiday lights,
// "Christmas gift picks" and a gift banner. It switches itself off after SEASON_ENDS.
// To switch it off sooner, set SEASON_ON to false and redeploy.
const SEASON_ON = true;
const SEASON_ENDS = new Date("2027-01-02T00:00:00+05:30"); // stays on through 1 January

export const FESTIVE = SEASON_ON && Date.now() < SEASON_ENDS.getTime();

// "Merry Christmas" until Christmas Day, then "Happy New Year".
export const GREETING = Date.now() < new Date("2026-12-26T00:00:00+05:30").getTime() ? "Merry Christmas" : "Happy New Year";
