import deepKeys from 'deep-keys';

import { Cidr4 } from './types/cidr4';
import { safeNumber, safeNumbers } from './types/safe-number';
import { get, set, merge, cloneDeep } from 'es-toolkit/compat';

/**
 * Numeric range operators supported by SNS.
 */
export type RangeOperator = '<' | '>' | '<=' | '>=';

/**
 * A helper type to create a dot prefix in front of non-empty strings.
 */
type DotPrefix<K extends string> = K extends '' ? '' : `.${K}`;

/**
 * A type used to recursively walks through an object of type `T`,
 * and generates a union of all possible paths to its properties,
 * up to a maximum depth `D`.
 * @template T the type of the object to walk through.
 * @template D the maximum depth to traverse the object.
 * @example foo | foo.bar | foo.bar.baz
 */
type Paths<T, D extends number = 5> = [D] extends [never] 
  ? never 
  : T extends object
    ? { [K in Extract<keyof T, string>]: 
          T[K] extends object 
            ? D extends 0 
              ? K 
              : K | `${K}${DotPrefix<Paths<T[K], Prev<D>>>}` 
            : K 
      }[Extract<keyof T, string>]
    : never;

/**
 * Helper type to get the previous number in a range.
 * It is used to decrement the depth D in the Paths type.
 * @example Prev<5> = 4, Prev<4> = 3, ...
 */
type Prev<T extends number> = T extends 5 ?
  4 : T extends 4 ?
  3 : T extends 3 ?
  2 : T extends 2 ?
  1 : T extends 1 ?
  0 : never;

/**
 * Recursively retrieves the type of a property at a given path P in an object T.
 * @example PathValue<{ foo: { bar: string } }, 'foo.bar'> = string
 */
type PathValue<T, P extends string> =
  T extends any
    ? P extends `${infer K}.${infer Rest}`
      ? K extends keyof T
        ? PathValue<T[K], Rest>
        : never
      : P extends keyof T
      ? T[P]
      : never
    : never;

/**
 * A condition describing the conditional logic applied on a given attribute.
 * This class is used to translate a conditional statement using a fluent
 * API, into a valid SNS conditional object.
 */
class Condition<T, P extends Paths<T>, V = PathValue<T, P>> {

  /**
   * Whether the condition is negated using
   * the `not` operator.
   */
  private negated: boolean;

  /**
   * The hierarchy of objects to describe how to address
   * a given attribute.
   */
  private scope: object;

  /**
   * The element in the message metadata to apply the
   * conditional statement on.
   */
  private subject: string;

  /**
   * Condition constructor.
   * @param subject the element in the message metadata
   * to apply the conditional statement on.
   */
  constructor(subject: P) {
    this.negated = false;
    this.subject = subject;
    this.scope   = this.createScope(subject);
  }

  /**
   * Initializes the scope of the conditional statement.
   * The scope represents the hierarchy of objects used to
   * address a given attribute.
   * For example, in SNS filtering, the subject `foo.bar` will
   * result in the following scope :
   *
   * {
   *   "foo": {
   *     "bar": {}
   *   }
   * }
   *
   * @param subject the element in the message metadata to
   * apply the conditional statement on.
   * @returns the created scope.
   */
  private createScope(subject: string) {
    const paths = subject.split('.');
    const value = {};

    // Transform the key object path into a scope hierarchy and set
    // the subject to the last key.
    paths.reduce((scope: any, key) => {
      scope[key] = {};
      return (scope[key]);
    }, value);

    return (value);
  }

  /**
   * The `equals` operator allows to express strict equality
   * conditionals between the subject and a string or numeric value.
   * @param value the value to compare the subject against.
   * @returns a new conditional statement.
   */
  public equals(value: V | null) {
    // If the value is null, we need to handle it separately.
    if (value === null) {
      if (this.negated) {
        throw new Error(
          'Null equality conditionals with the `not` operator are not supported by SNS.'
        );
      } else {
        set(this.scope, this.subject, [null]);
      }
      return (new ConditionalStatement(this.scope, this.subject));
    }

    // For non-null values, we handle them based on their type.
    switch (typeof value) {
      case 'string':
        return (this.includes(value));

      case 'number':
        if (this.negated) {
          throw new Error(
            'Strict equal numeric value conditionals with the `not` operator are not supported by SNS.'
          );
        }
        set(this.scope, this.subject, [{'numeric': ['=', safeNumber(value)]}]);
        break;

      case 'boolean':
        if (this.negated) {
          throw new Error(
            'Boolean equality conditionals with the `not` operator are not supported by SNS.'
          );
        } else {
          set(this.scope, this.subject, [value]);
        }
        break;

      default:
        throw new Error(`Unsupported value type for equals: ${typeof value}`);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }
  
  /**
   * The `equalsIgnoreCase` operator allows to express
   * a case-insensitive equality conditional between the subject
   * and a string value.
   * @param value a string to compare the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for string subjects.
   */
  public equalsIgnoreCase(this: Condition<T, P, string>, value: string): ConditionalStatement;
  public equalsIgnoreCase(this: Condition<T, P, unknown>, value: never): never;
  public equalsIgnoreCase(value: string) {
    if (this.negated) {
      throw new Error(
        'Case-insensitive string equality conditionals with the `not` operator are not supported by SNS.'
      );
    } else {
      set(this.scope, this.subject, [{'equals-ignore-case': value}]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `lt` operator allows to express a less than
   * conditional between the subject and a numeric value.
   * @param value the value to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for numeric subjects.
   */
  public lt(this: Condition<T, P, number>, value: number): ConditionalStatement;
  public lt(this: Condition<T, P, unknown>, value: never): never;
  public lt(value: number) {
    if (this.negated) {
      set(this.scope, this.subject, [{'numeric': ['>=', safeNumber(value)]}]);
    } else {
      set(this.scope, this.subject, [{'numeric': ['<', safeNumber(value)]}]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `gt` operator allows to express a greater than
   * conditional between the subject and a numeric value.
   * @param value the value to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for numeric subjects.
   */
  public gt(this: Condition<T, P, number>, value: number): ConditionalStatement;
  public gt(this: Condition<T, P, unknown>, value: never): never;
  public gt(value: number) {
    if (this.negated) {
      set(this.scope, this.subject, [{'numeric': ['<=', safeNumber(value)]}]);
    } else {
      set(this.scope, this.subject, [{'numeric': ['>', safeNumber(value)]}]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `lte` operator allows to express a less than or
   * equal conditional between the subject and a numeric value.
   * @param value the value to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for numeric subjects.
   */
  public lte(this: Condition<T, P, number>, value: number): ConditionalStatement;
  public lte(this: Condition<T, P, unknown>, value: never): never;
  public lte(value: number) {
    return (this.not() as Condition<T, P, number>).gt(value);
  }

  /**
   * The `gte` operator allows to express a greater than or
   * equal conditional between the subject and a numeric value.
   * @param value the value to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for numeric subjects.
   */
  public gte(this: Condition<T, P, number>, value: number): ConditionalStatement;
  public gte(this: Condition<T, P, unknown>, value: never): never;
  public gte(value: number) {
    return (this.not() as Condition<T, P, number>).lt(value);
  }

  /**
   * The `between` operator allows to express a range
   * conditional on a numeric value.
   * @param value the value to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for numeric subjects.
   */
  public between(this: Condition<T, P, number>, operand_1: number, operand_2: number): ConditionalStatement;
  public between(this: Condition<T, P, unknown>, operand_1: never, operand_2: never): never;
  public between(operand_1: number, operand_2: number) {
    const gteOp: RangeOperator = '>=';
    const lteOp: RangeOperator = '<=';

    if (this.negated) {
      throw new Error('Range comparisons do not support the `not` operator.');
    }
    set(this.scope, this.subject, [{'numeric': [gteOp, safeNumber(operand_1), lteOp, safeNumber(operand_2)]}]);
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `includes` operator allows to express a conditional
   * on a string or numeric set of values.
   * @param values the values to check the subject against.
   * @returns a new conditional statement.
   */
  public includes(...values: Array<V | null>) {
    if (values.length === 0) {
      throw new Error('includes() requires at least one value');
    }

    if (this.negated) {
      if (typeof values[0] === 'string') {
        set(this.scope, this.subject, [{'anything-but': [...values]}]);
      } else {
        set(this.scope, this.subject, [{'anything-but': safeNumbers([...values] as number[])}]);
      }
    } else {
      set(this.scope, this.subject, [...values]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `startsWith` operator allows to express a conditional
   * on a string prefix.
   * @param value the prefix to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for string subjects.
   */
  public startsWith(this: Condition<T, P, string>, value: string): ConditionalStatement;
  public startsWith(this: Condition<T, P, unknown>, value: never): never;
  public startsWith(value: string) {
    if (this.negated) {
      set(this.scope, this.subject, [{'anything-but': {'prefix': value}}]);
    } else {
      set(this.scope, this.subject, [{'prefix': value}]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `endsWith` operator allows to express a conditional
   * on a string suffix.
   * @param value the suffix to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for string subjects.
   */
  public endsWith(this: Condition<T, P, string>, value: string): ConditionalStatement;
  public endsWith(this: Condition<T, P, unknown>, value: never): never;
  public endsWith(value: string) {
    if (this.negated) {
      throw new Error(
        'String suffix conditionals with the `not` operator are not supported by SNS.'
      );
    } else {
      set(this.scope, this.subject, [{'suffix': value}]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `exists` operator allows to express a conditional
   * on the existence of a given attribute.
   * @returns a new conditional statement.
   */
  public exists() {
    set(this.scope, this.subject, [{ exists: !this.negated }]);
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `matches` operator allows to express a conditional
   * on a CIDR notation.
   * @param value the CIDR notation to check the subject against.
   * @returns a new conditional statement.
   * @note this method is only supported for string subjects
   */
  public matches(this: Condition<T, P, string>, value: Cidr4): ConditionalStatement;
  public matches(this: Condition<T, P, unknown>, value: never): never;
  public matches(value: Cidr4) {
    if (this.negated) {
      throw new Error(
        'CIDR notation conditionals with the `not` operator are not supported by SNS.'
      );
    } else {
      set(this.scope, this.subject, [{'cidr': value.value}]);
    }
    return (new ConditionalStatement(this.scope, this.subject));
  }

  /**
   * The `not` operator allows to negate the current
   * conditional statement.
   * @returns the current conditional statement.
   */
  public not() {
    this.negated = !this.negated;
    return (this);
  }

  /**
   * @returns whether the current conditional statement
   * is negated.
   */
  public isNegated() {
    return (this.negated);
  }

  /**
   * @returns the JSON representation of the current
   * conditional statement.
   */
  public getScope() {
    return (this.scope);
  }

  /**
   * @returns the subject of the conditional statement.
   */
  public getSubject() {
    return (this.subject);
  }
}

/**
 * A conditional statement holds the result of different
 * conditions, translated into the SNS filtering syntax.
 * It allows users to chain multiple conditions using the
 * `and` operator.
 */
export class ConditionalStatement {

  /**
   * Constructor for the conditional statement.
   * @param aggregate the aggregate object containing the
   * conditions to apply.
   * @param subjectValue the subject of the conditional statement.
   */
  constructor(
    private aggregate: object,
    private subjectValue: string
  ) {}

  /**
   * The `and` operator allows to chain multiple conditions
   * on the same subject.
   * @param condition the condition to add to the current
   * conditional statement.
   * @returns the current conditional statement.
   */
  public and(cond: ConditionalStatement) {
    // Get the non-object keys in the aggregate and condition.
    const aggregateKeys = deepKeys(this.aggregate);
    const conditionKeys = deepKeys(cond.value());

    // Check whether some keys in condition alter one of the keys in the aggregate.
    // This is not allowed as applying a condition below a non-object key does not
    // make sense in SNS filtering.
    for (const conditionKey of conditionKeys) {
      for (const aggregateKey of aggregateKeys) {
        if (conditionKey.startsWith(aggregateKey + '.') || conditionKey === aggregateKey) {
          throw new Error(
            `Cannot apply condition on '${cond.subject()}' that alters the existing key '${aggregateKey}' in the aggregate.`
          );
        }
      }
    }

    // Deep-clone the aggregates.
    const leftAgg  = cloneDeep(this.aggregate);
    const rightAgg = cloneDeep(cond.aggregate);

    // Merge the left subtree and right subtree
    // This handles the simple-key AND logic.
    const merged = merge({}, leftAgg, rightAgg);

    // Check if the right condition had a top-level $or
    // If so, hoist it out so it's alongside 'data' (or whichever keys).
    if ((rightAgg as any).$or) {
      // Remove $or from rightAgg level under any nested objects
      // and reattach it at the 'merged' root.
      const orArray = (rightAgg as any).$or as object[];

      // Remove nested $or inside the merged object:
      // We need to find and remove it wherever it landed.
      // For simplicity, we know we merged rightAgg entirely, so:
      delete (merged as any).$or;

      // Build the final combined aggregate with hoisted OR.
      return (new ConditionalStatement(
        { ...merged, $or: orArray },
        this.subjectValue
      ));
    }

    // No OR to hoist, just return the merged AND.
    return (new ConditionalStatement(
      merged,
      this.subjectValue
    ));
  }

  /**
   * The `or` operator allows the combination of multiple
   * conditional statements using a logical OR.
   * @param cond the conditional statement to add to the current
   * conditional statement.
   * @returns a new conditional statement with the combined conditions.
   */
  public or(cond: ConditionalStatement) {
    const leftAgg  = cloneDeep(this.aggregate);
    const rightAgg = cloneDeep(cond.aggregate);

    // Split each subject into its path segments.
    const leftPath  = this.subjectValue.split('.');   // e.g. ['data','type']
    const rightPath = cond.subjectValue.split('.');   // e.g. ['data','status']

    // Compute the longest common prefix.
    const prefix: string[] = [];
    for (let i = 0; i < Math.min(leftPath.length, rightPath.length); i++) {
      if (leftPath[i] === rightPath[i]) {
        prefix.push(leftPath[i]);
      } else {
        break;
      }
    }

    // CASE A: Shared parent path → nested OR under that key.
    if (prefix.length > 0) {
      const subTree1 = get(leftAgg,  prefix);
      const subTree2 = get(rightAgg, prefix);

      // Get the conditions from the left-hand side.
      const leftBranches = ('$or' in (subTree1 as any))
                         ? (subTree1 as any).$or
                         : [subTree1];

      // The right-hand side is a single new branch.
      const rightBranch = subTree2;

      // Combine them.
      const newOrArray = [...leftBranches, rightBranch];

      // Re-wrap under the prefix.
      const newAgg: any = {};
      set(newAgg, prefix, { $or: newOrArray });

      return (new ConditionalStatement(newAgg, prefix.join('.')));
    }

    // CASE B: No shared parent → flat root-level OR.
    const leftBranches  = Array.isArray((leftAgg  as any).$or)
      ? (leftAgg  as any).$or
      : [ leftAgg ];
    const rightBranches = Array.isArray((rightAgg as any).$or)
      ? (rightAgg as any).$or
      : [ rightAgg ];

    return (new ConditionalStatement(
      { $or: [...leftBranches, ...rightBranches] },
      this.subjectValue
    ));
  }


  /**
   * @returns the SNS filtering syntax associated with
   * the conditional statement.
   */
  public value() {
    return (this.aggregate);
  }

  /**
   * @returns the subject of the conditional statement.
   */
  public subject() {
    return (this.subjectValue);
  }

  /**
   * @returns the JSON representation of the conditional
   * statement.
   */
  public toJSON() {
    return (this.value());
  }
}

/**
 * Creates a new conditional statement using
 * the given subject.
 * @param subject the path to the attribute in the object
 * to capture as the subject of the conditional statement.
 * @returns a new incomplete conditional statement.
 */
export function when(path: string): Condition<any, string, any> {
  return (new Condition<any, string, any>(path));
}

/**
 * Creates a new type-safe conditional statement using
 * the given subject.
 * @param subject the path to the attribute in the object
 * to capture as the subject of the conditional statement.
 * @returns a new incomplete conditional statement.
 */
export function TypedCondition<T>() {
  return <P extends Paths<T>>(path: P): Condition<T, P, PathValue<T, P>> => {
    return (new Condition<T, P, PathValue<T, P>>(path));
  };
}

export { cidr4 } from './types/cidr4';
