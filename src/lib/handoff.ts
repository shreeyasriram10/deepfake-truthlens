/** Carries files picked on one page over to the analyser, without storing them anywhere. */
let waiting: File[] = [];
export const handOff = (f: File[]) => {
  waiting = f;
};
export const takeHandOff = () => {
  const f = waiting;
  waiting = [];
  return f;
};
