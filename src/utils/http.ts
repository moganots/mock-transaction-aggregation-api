import { isSet } from ".";

export const appendPaths = (
  baseUrl: string,
  ...paths: unknown[]
): string => {
  return [baseUrl, ...paths].filter(isSet).join("/");
};
