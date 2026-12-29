/** Hand angles in degrees. They keep growing through the day, so the hands always turn forwards. */
export const handAngles = (secondsOfDay: number) => {
  const minutes = Math.floor(secondsOfDay / 60);
  return { hour: minutes * 0.5, minute: minutes * 6, second: secondsOfDay * 6 };
};

export const at = (hour: number, minute = 0) => (hour * 60 + minute) * 60;

/** Seconds since midnight, by the reader's own clock. */
export const secondsOfDay = (date: Date) =>
  at(date.getHours(), date.getMinutes()) + date.getSeconds();
