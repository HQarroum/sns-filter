/**
 * Maximum allowed value for a number in AWS SNS filtering.
 * @value 10^9 or 1,000,000,000
 */
export const MAX_SNS_NUMBER = 10 ** 9;

/**
 * Minimum allowed value for a number in AWS SNS filtering.
 * @value -10^9 or -1,000,000,000
 */
export const MIN_SNS_NUMBER = -(10 ** 9);

/**
 * Maximum digits of accuracy after the decimal point
 * in AWS SNS filtering.
 * @value 1e5
 */
export const MAX_SNS_DIGITS_OF_ACCURACY = 1e5;

/**
 * Ensures that a given number is safe to use in SNS filtering.
 * It checks whether the number is finite, within the bounds of SNS filtering,
 * and has at most five digits of accuracy after the decimal point.
 * @param value the number to check.
 * @returns the validated number.
 * @throws Error if the number is not valid for SNS filtering.
 */
export const safeNumber = (value: number): number => {
  // Check if the value is a number
  if (typeof value !== 'number') {
    throw new Error(`Value ${value} is not a number.`);
  }

  // Check if the value is finite.
  if (!Number.isFinite(value)) {
    throw new Error(`Value ${value} must be a finite number.`);
  }

  // Check whether the value is within the bounds of SNS filtering.
  if (value < MIN_SNS_NUMBER || value > MAX_SNS_NUMBER) {
    throw new Error(
      `Value ${value} is out of bounds for SNS filtering. Must be between ${MIN_SNS_NUMBER} and ${MAX_SNS_NUMBER}.`
    );
  }

  // Check whether the value has more than 5 digits of accuracy after the decimal point.
  if (!Number.isInteger(value * MAX_SNS_DIGITS_OF_ACCURACY)) {
    throw new Error(
      `Value ${value} must have at most five digits after the decimal point.`
    );
  }
  
  return (value);
};

/**
 * Ensures that all numbers in the given array are safe to use in SNS filtering.
 * It applies the `safeNumber` function to each number in the array.
 * @param values the array of numbers to check.
 * @returns an array of validated numbers.
 */
export const safeNumbers = (values: number[]): number[] => {
  return (values.map(safeNumber));
};
