const test = require('tape');
const wellio = require('../../index.js');

// Regression tests for UNIT/DATA parsing of header lines ("MNEM.UNIT DATA : DESCRIPTION").
// Per LAS 2.0, UNIT starts right after the first "." and ends at the first space,
// and DATA is everything between that and the colon.

function wellInfoLine(line) {
  const las = [
    '~VERSION INFORMATION',
    ' VERS.   2.0 : CWLS LOG ASCII STANDARD - VERSION 2.0',
    ' WRAP.   NO  : ONE LINE PER DEPTH STEP',
    '~WELL INFORMATION',
    line,
    '~CURVE INFORMATION',
    'DEPT.M : DEPTH',
    '~A',
    '1',
    '',
  ].join('\n');
  const block = wellio.las2json(las)['WELL INFORMATION BLOCK'];
  return block[Object.keys(block)[0]];
}

test('las2json: header UNIT and DATA are parsed per LAS 2.0', function (t) {
  const cases = [
    [' NULL. -999.2500:NULL Value', '', '-999.2500'],
    ['NULL.     -999.25   : NULL VALUE', '', '-999.25'],
    ['STRT.M        390     : START DEPTH', 'M', '390'],
    ['STRT.FT  1670.000000 : START DEPTH', 'FT', '1670.000000'],
    ['UWI .   100.123.45.6789 : UNIQUE WELL ID', '', '100.123.45.6789'],
    ['DATE.   13/12/1986 : LOG DATE', '', '13/12/1986'],
    ['BASE.         S.L.     : HOME BASE', '', 'S.L.'],
    ['WELL.   ANY ET AL 12-34-12-34 : WELL', '', 'ANY ET AL 12-34-12-34'],
  ];
  t.plan(cases.length * 2);
  cases.forEach(function ([line, unit, data]) {
    const obj = wellInfoLine(line);
    t.equal(obj.UNIT, unit, `UNIT of "${line}"`);
    t.equal(obj.DATA, data, `DATA of "${line}"`);
  });
});

test('las2json: header and curve UNITs from a sample file', function (t) {
  t.plan(5);
  const well_json = wellio.las2json(wellio.loadLAS('assets/00-01-01-073-05W5-0.LAS'));
  const well = well_json['WELL INFORMATION BLOCK'];
  const curves = well_json['CURVE INFORMATION BLOCK'];
  t.equal(well.STRT.UNIT, 'M', 'STRT unit is M');
  t.equal(well.NULL.DATA, '-999.2500', 'NULL data is -999.2500');
  t.equal(curves.DPHI.UNIT, 'V/V', 'DPHI unit is V/V');
  t.equal(curves.ILD.UNIT, 'OHMM', 'ILD unit is OHMM (space before the dot)');
  t.equal(curves.DPHI.DATA, '00 890 00 00', 'DPHI curve code is kept intact');
});
