// Import this first in every CLI entry point. `releaseDate` is a timestamp WITHOUT time zone: node-pg writes a JS Date
// as local wall-clock time, so the stored value (and a later rollback guard) would depend on the operator's machine.
process.env.TZ = 'UTC';
if (new Date(2020, 0, 1).getTimezoneOffset() !== 0)
  throw new Error('Could not force the UTC time zone; refusing to run');
