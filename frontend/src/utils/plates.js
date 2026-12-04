
// Romanian county codes used on number plates (B is Bucharest). Same list as on the server.
const COUNTIES =
  "AB AG AR B BC BH BN BR BT BV BZ CJ CL CS CT CV DB DJ GJ GL GR HD HR IF IL IS MH MM MS NT OT PH SB SJ SM SV TL TM TR VL VN VS".split(" ");

// "cj45xyz" or "CJ-45-XYZ" -> "CJ 45 XYZ"; null if it is not a Romanian plate
// (B 12 ABC / B 123 ABC for Bucharest, CJ 45 XYZ for a county)
export function normalizePlate(value) {
  const compact = value.toUpperCase().replace(/[\s-]/g, "");
  const match = compact.match(/^(B)(\d{2,3})([A-Z]{3})$/) || compact.match(/^([A-Z]{2})(\d{2})([A-Z]{3})$/);
  if (!match || !COUNTIES.includes(match[1])) return null;
  return `${match[1]} ${match[2]} ${match[3]}`;
}