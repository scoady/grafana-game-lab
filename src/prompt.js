export const instructions =
  'Design a fun new slalom. Use no tools. Reply only with JSON {"lanes":[...]}. ' +
  'Use exactly the given number of gates. Start with 0. Every entry must be -1, 0 or 1. ' +
  'Use at least two lanes. Change the sequence. Do not add any other fields.';

export function inputs(gates) {
  return JSON.stringify({ count: gates.length, current: gates.map((g) => g.lane) });
}
export const briefFor = (gates) => instructions + '\n' + inputs(gates);
