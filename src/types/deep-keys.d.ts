declare module 'deep-keys' {
  /**
   * Given an object, returns an array of all of its deep property paths
   * (with dot-notation), e.g. ['foo', 'foo.bar', 'baz', ...]
   */
  export default function deepKeys(obj: object): string[];
}
