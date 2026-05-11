export const isSet = (value: any) => {
  return !(
    value === null ||
    value === undefined ||
    ["null", "undefined"].includes(
      String(value)?.trim()?.toLocaleLowerCase(),
    ) ||
    String(value)?.trim()?.length === 0 ||
    Object.keys(value)?.length === 0
  );
};
