import isCidr from 'is-cidr';

/**
 * Type representing a valid IPv4 CIDR notation.
 * It is a string that is validated using the `is-cidr` library.
 * @example 192.168.1.0/24
 */
export type Cidr4 = {
  value: string,
  __type: 'Cidr4'
};

/**
 * Creates a new Cidr4 type from a given CIDR string.
 * It validates the CIDR string using the `is-cidr` library.
 * @param cidr the CIDR string to validate and convert.
 * @returns a Cidr4 object with the validated CIDR string.
 * @throws Error if the CIDR string is not valid.
 */
export const cidr4 = (cidr: string): Cidr4 => {
  if (!isCidr.v4(cidr)) {
    throw new Error(`Invalid IPv4 CIDR notation: ${cidr}`);
  }
  return ({ __type: 'Cidr4', value: cidr });
};
