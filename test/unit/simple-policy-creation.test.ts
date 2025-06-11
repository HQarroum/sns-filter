import deepEqual from 'deep-equal';

import { strictEqual, throws } from 'node:assert';
import { describe, it } from 'node:test';
import { cidr4 } from '../../src/types/cidr4.js';
import { safeNumber } from '../../src/types/safe-number.js';

import {
  when,
  TypedCondition
} from '../../src/index.js';

describe('Simple SNS Policy', () => {

  /**
   * Simple unary conditions.
   */
  it('should be able to match simple unary conditions', async () => {
    const condition = when('data.metadata.properties.kind');
    const value = {
      data: {
        metadata: {
          properties: {
            kind: {}
          }
        }
      }
    };

    strictEqual(condition.getSubject(), 'data.metadata.properties.kind');
    strictEqual(condition.isNegated(), false);
    strictEqual(deepEqual(condition.getScope(), value), true);
    strictEqual(condition.not().isNegated(), true);
    strictEqual(condition.not().isNegated(), false);
  });

  /**
   * Simple equality conditions.
   */
  it('should be able to create simple equality conditions', () => {
    // Single level equality condition.
    const value_1 = {
      foo: ['text']
    };

    // Nested equality condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: ['text']
          }
        }
      }
    };

    // Negated equality condition.
    const value_3 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'anything-but': ['text']
            }]
          }
        }
      }
    };

    // Number equality condition.
    const value_4 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '=',
                42.5
              ]
            }]
          }
        }
      }
    };

    // Boolean equality condition.
    const value_5 = {
      data: {
        metadata: {
          properties: {
            kind: [true]
          }
        }
      }
    };

    // Null equality condition.
    const value_6 = {
      data: {
        metadata: {
          properties: {
            kind: [null]
          }
        }
      }
    };

    // Single level equality condition.
    const statement_1 = when('foo').equals('text');
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested equality condition.
    const statement_2 = when('data.metadata.properties.kind').equals('text');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Negated equality condition.
    const statement_3 = when('data.metadata.properties.kind').not().equals('text');
    strictEqual(deepEqual(statement_3.value(), value_3), true);

    // Number equality condition.
    const statement_4 = when('data.metadata.properties.kind').equals(42.5);
    strictEqual(deepEqual(statement_4.value(), value_4), true);

    // Boolean equality condition.
    const statement_5 = when('data.metadata.properties.kind').equals(true);
    strictEqual(deepEqual(statement_5.value(), value_5), true);

    // Null equality condition.
    const statement_6 = when('data.metadata.properties.kind').equals(null);
    strictEqual(deepEqual(statement_6.value(), value_6), true);

    // Invalid number equality condition.
    throws(() => when('data.metadata.properties.kind').not().equals(42));

    // Invalid boolean equality condition.
    throws(() => when('data.metadata.properties.kind').not().equals(false));

    // Invalid null equality condition.
    throws(() => when('data.metadata.properties.kind').not().equals(null));

    // Invalid number equality condition.
    throws(() => when('data.metadata.properties.kind').equals(42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').equals(42.423323));
    throws(() => when('data.metadata.properties.kind').equals(-42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').equals(NaN));
    throws(() => when('data.metadata.properties.kind').equals(Infinity));
    throws(() => when('data.metadata.properties.kind').equals(-Infinity));
  });

  /**
   * Simple case-insensitive equality conditions.
   */
  it('should be able to create simple case-insensitive equality conditions', () => {
    // Single level case-insensitive equality condition.
    const value_1 = {
      foo: [{'equals-ignore-case': 'text'}]
    };

    // Nested case-insensitive equality condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'equals-ignore-case': 'text'
            }]
          }
        }
      }
    };

    // Single level case-insensitive equality condition.
    const statement_1 = when('foo').equalsIgnoreCase('text');
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested case-insensitive equality condition.
    const statement_2 = when('data.metadata.properties.kind').equalsIgnoreCase('text');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Single level negated case-insensitive equality condition.
    throws(() => when('data.metadata.properties.kind').not().equalsIgnoreCase('text'));
  });

  /**
   * Simple inclusion conditions.
   */
  it('should be able to create simple inclusion conditions', () => {
    // Single level inclusion condition.
    const value_1 = {
      foo: ['text', 'image']
    };

    // Nested inclusion condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: ['text', 'image']
          }
        }
      }
    };

    // Number inclusion condition.
    const value_3 = {
      data: {
        metadata: {
          properties: {
            kind: [42, 43]
          }
        }
      }
    };

    // Boolean inclusion condition.
    const value_4 = {
      data: {
        metadata: {
          properties: {
            kind: [true, 10]
          }
        }
      }
    };

    // Single level inclusion condition.
    const statement_1 = when('foo').includes('text', 'image');
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested inclusion condition.
    const statement_2 = when('data.metadata.properties.kind').includes('text', 'image');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Boolean inclusion condition.
    const statement_4 = when('data.metadata.properties.kind').includes(true, 10);
    strictEqual(deepEqual(statement_4.value(), value_4), true);

    // Number inclusion condition.
    const statement_3 = when('data.metadata.properties.kind').includes(42, 43);
    strictEqual(deepEqual(statement_3.value(), value_3), true);
  });

  /**
   * Simple negated inclusion conditions.
   */
  it('should be able to create simple negated inclusion conditions', () => {
    // Single level negated inclusion condition.
    const value_1 = {
      foo: [{
        'anything-but': ['text', 'image']
      }]
    };

    // Nested negated inclusion condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'anything-but': ['text', 'image']
            }]
          }
        }
      }
    };

    // Negated numeric inclusion condition.
    const value_3 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'anything-but': [42]
            }]
          }
        }
      }
    };

    // Single level negated inclusion condition.
    const statement_1 = when('foo').not().includes('text', 'image');
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested negated inclusion condition.
    const statement_2 = when('data.metadata.properties.kind').not().includes('text', 'image');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Negated numeric inclusion condition.
    const statement_3 = when('data.metadata.properties.kind').not().includes(42);
    strictEqual(deepEqual(statement_3.value(), value_3), true);

    // Invalid negated inclusion condition.
    throws(() => when('data.metadata.properties.kind').not().includes(42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').not().includes(42_000_000_000_000, 1));
    throws(() => when('data.metadata.properties.kind').not().includes(42.423323));
    throws(() => when('data.metadata.properties.kind').not().includes(NaN));
    throws(() => when('data.metadata.properties.kind').not().includes(Infinity));
  });

  /**
   * Simple bounded numeric conditions.
   */
  it('should be able to create simple bounded numeric conditions', () => {
    // Single level bounded numeric condition.
    const value_1 = {
      foo: [{
        'numeric': [
          '>=',
          0,
          '<=',
          10
        ]
      }]
    };

    // Nested bounded numeric condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '>=',
                0,
                '<=',
                10
              ]
            }]
          }
        }
      }
    };

    // Single level bounded numeric condition.
    const statement_1 = when('foo').between(0, 10);
    strictEqual(deepEqual(statement_1.value(), value_1), true);
    strictEqual(statement_1.subject(), 'foo');

    // Nested bounded numeric condition.
    const statement_2 = when('data.metadata.properties.kind').between(0, 10);
    strictEqual(deepEqual(statement_2.value(), value_2), true);
    strictEqual(statement_2.subject(), 'data.metadata.properties.kind');

    // Invalid negated bounded numeric condition.
    throws(() => when('data.metadata.properties.kind').not().between(0, 10));

    // Invalid bounded numeric condition.
    throws(() => when('data.metadata.properties.kind').between(42_000_000_000_000, 1));
    throws(() => when('data.metadata.properties.kind').between(1, 42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').between(42.423323, 1));
    throws(() => when('data.metadata.properties.kind').between(1, 42.423323));
    throws(() => when('data.metadata.properties.kind').between(-42_000_000_000_000, 1));
    throws(() => when('data.metadata.properties.kind').between(1, -42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').between(NaN, 1));
    throws(() => when('data.metadata.properties.kind').between(1, NaN));
    throws(() => when('data.metadata.properties.kind').between(Infinity, 1));
    throws(() => when('data.metadata.properties.kind').between(1, Infinity));
  });

  /**
   * Safe number unit tests.
   */
  it('should be able to create safe numbers', () => {
    throws(() => safeNumber(42_000_000_000_000));
    throws(() => safeNumber(42.423323));
    throws(() => safeNumber(NaN));
    throws(() => safeNumber(Infinity));
    throws(() => safeNumber(-Infinity));
    throws(() => safeNumber('text' as any));
    strictEqual(safeNumber(42), 42);
    strictEqual(safeNumber(0), 0);
    strictEqual(safeNumber(-42), -42);
    strictEqual(safeNumber(42.0), 42);
  });

  /**
   * Simple numeric conditions.
   */
  it('should be able to create simple numeric conditions', () => {
    const greater = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '>',
                10
              ]
            }]
          }
        }
      }
    };

    const lower = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '<',
                10
              ]
            }]
          }
        }
      }
    };

    const greaterOrEqual = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '>=',
                10
              ]
            }]
          }
        }
      }
    };

    const lowerOrEqual = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '<=',
                10
              ]
            }]
          }
        }
      }
    };

    const negatedGreaterThan = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '<=',
                10
              ]
            }]
          }
        }
      }
    };

    const negatedLowerThan = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '>=',
                10
              ]
            }]
          }
        }
      }
    };

    const negatedGreaterOrEqual = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '<',
                10
              ]
            }]
          }
        }
      }
    };

    const negatedLowerOrEqual = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'numeric': [
                '>',
                10
              ]
            }]
          }
        }
      }
    };

    // Greater than condition.
    const greaterCondition = when('data.metadata.properties.kind').gt(10);
    strictEqual(deepEqual(greaterCondition.value(), greater), true);

    // Lower than condition.
    const lowerCondition = when('data.metadata.properties.kind').lt(10);
    strictEqual(deepEqual(lowerCondition.value(), lower), true);

    // Greater or equal condition.
    const greaterOrEqualCondition = when('data.metadata.properties.kind').gte(10);
    strictEqual(deepEqual(greaterOrEqualCondition.value(), greaterOrEqual), true);

    // Lower or equal condition.
    const lowerOrEqualCondition = when('data.metadata.properties.kind').lte(10);
    strictEqual(deepEqual(lowerOrEqualCondition.value(), lowerOrEqual), true);

    // Negated greater than condition.
    const negatedGreaterCondition = when('data.metadata.properties.kind').not().gt(10);
    strictEqual(deepEqual(negatedGreaterCondition.value(), negatedGreaterThan), true);

    // Negated lower than condition.
    const negatedLowerCondition = when('data.metadata.properties.kind').not().lt(10);
    strictEqual(deepEqual(negatedLowerCondition.value(), negatedLowerThan), true);

    // Negated greater or equal condition.
    const negatedGreaterOrEqualCondition = when('data.metadata.properties.kind').not().gte(10);
    strictEqual(deepEqual(negatedGreaterOrEqualCondition.value(), negatedGreaterOrEqual), true);

    // Negated lower or equal condition.
    const negatedLowerOrEqualCondition = when('data.metadata.properties.kind').not().lte(10);
    strictEqual(deepEqual(negatedLowerOrEqualCondition.value(), negatedLowerOrEqual), true);

    // Invalid numeric condition.
    throws(() => when('data.metadata.properties.kind').gt(42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').lt(42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').gte(42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').lte(42_000_000_000_000));
    throws(() => when('data.metadata.properties.kind').gt(42.423323));
    throws(() => when('data.metadata.properties.kind').lt(42.423323));
    throws(() => when('data.metadata.properties.kind').gte(42.423323));
    throws(() => when('data.metadata.properties.kind').lte(42.423323));
  });

  /**
   * Simple existence conditions.
   */
  it('should be able to create simple existence conditions', () => {
    // Single level existence condition.
    const value_1 = {
      foo: [{
        exists: true
      }]
    };
    
    // Nested existence condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              exists: true
            }]
          }
        }
      }
    };

    // Negated existence condition.
    const value_3 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              exists: false
            }]
          }
        }
      }
    };

    // Single level existence condition.
    const statement_1 = when('foo').exists();
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested existence condition.
    const statement_2 = when('data.metadata.properties.kind').exists();
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Negated existence condition.
    const statement_3 = when('data.metadata.properties.kind').not().exists();
    strictEqual(deepEqual(statement_3.value(), value_3), true);
  });

  /**
   * Simple prefix conditions.
   */
  it('should be able to create simple prefix conditions', () => {
    // Single level prefix condition.
    const value_1 = {
      foo: [{
        'prefix': 'text'
      }]
    };

    // Nested prefix condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'prefix': 'text'
            }]
          }
        }
      }
    };

    // Negated prefix condition.
    const value_3 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'anything-but': {
                'prefix': 'text'
              }
            }]
          }
        }
      }
    };

    // Single level prefix condition.
    const statement_1 = when('foo').startsWith('text');
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested prefix condition.
    const statement_2 = when('data.metadata.properties.kind').startsWith('text');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Negated prefix condition.
    const statement_3 = when('data.metadata.properties.kind').not().startsWith('text');
    strictEqual(deepEqual(statement_3.value(), value_3), true);
  });

  /**
   * Simple suffix conditions.
   */
  it('should be able to create simple suffix conditions', () => {
    // Single level suffix condition.
    const value_1 = {
      foo: [{
        'suffix': 'text'
      }]
    };

    // Nested suffix condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'suffix': 'text'
            }]
          }
        }
      }
    };

    // Single level suffix condition.
    const statement_1 = when('foo').endsWith('text');
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested suffix condition.
    const statement_2 = when('data.metadata.properties.kind').endsWith('text');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Negated suffix condition.
    throws(() => when('data.metadata.properties.kind').not().endsWith('text'));
  });

  /**
   * Simple CIDR match conditions.
   */
  it('should be able to create simple CIDR match conditions', () => {
    // Single level CIDR match condition.
    const value_1 = {
      foo: [{
        'cidr': '192.168.1.0/24'
      }]
    };

    // Nested CIDR match condition.
    const value_2 = {
      data: {
        metadata: {
          properties: {
            kind: [{
              'cidr': '192.168.1.0/24'
            }]
          }
        }
      }
    };

    // Single level CIDR match condition.
    const statement_1 = when('foo').matches(cidr4('192.168.1.0/24'));
    strictEqual(deepEqual(statement_1.value(), value_1), true);

    // Nested CIDR match condition.
    const statement_2 = when('data.metadata.properties.kind').matches(cidr4('192.168.1.0/24'));
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Negated CIDR match condition.
    throws(() => when('data.metadata.properties.kind').not().matches(cidr4('192.168.1.0/24')));

    // Invalid CIDR match condition.
    throws(() => when('data.metadata.properties.kind').matches(cidr4('invalid-cidr')));

    // Invalid IPv6 CIDR match condition.
    throws(() => when('data.metadata.properties.kind').matches(cidr4('2001:db8::/32')));
  });

  /**
   * Condition serialization.
   */
  it('should be able to be serialized', () => {
    const value = {
      data: {
        metadata: {
          properties: {
            kind: ['text']
          }
        }
      }
    };

    const statement = when('data.metadata.properties.kind').equals('text');
    strictEqual(JSON.stringify(statement), JSON.stringify(value));
  });

  /**
   * Typed conditions.
   */
  it('should be able to create typed conditions', () => {
    const value = {
      data: {
        foo: [{
          'numeric': [
            '=',
            42
          ]
        }]
      }
    };

    const value_2 = {
      data: {
        bar: ['text', 'image']
      }
    };

    const value_3 = {
      data: {
        bool: [true, false]
      }
    };

    // Define a type for the condition.
    type MyType = {
      data: {
        foo: number;
        bar: string;
        bool: boolean;
      };
    };

    // Create a typed condition.
    const when = TypedCondition<MyType>();

    // Create a typed statement.
    const statement = when('data.foo').equals(42);
    strictEqual(deepEqual(statement.value(), value), true);

    // Create a typed statement with a different subject.
    const statement_2 = when('data.bar').includes('text', 'image');
    strictEqual(deepEqual(statement_2.value(), value_2), true);

    // Create a typed statement with a boolean value.
    const statement_3 = when('data.bool').includes(true, false);
    strictEqual(deepEqual(statement_3.value(), value_3), true);

    // Invalid typed statement.
    throws(() => when('data.foo').includes());
  });

  /**
   * Typed conditions with union types.
   */
  it('should be able to create typed conditions with union types', () => {
    const value = {
      data: {
        '$or': [{
          'foo': [null]
        }, {
          'bar': ['text']
        }]
      }
    };

    // Define a type for the condition with union types.
    type MyType = {
      data: {
        foo: number;
      };
    };

    // Define a second type for the condition.
    type MyType2 = {
      data: {
        bar: string;
      };
    };

    // Create a typed condition.
    const when = TypedCondition<MyType | MyType2>();

    // Create a typed statement.
    const statement = when('data.foo')
      .equals(null)
      .or(when('data.bar').equals('text'));

    strictEqual(deepEqual(statement.value(), value), true);
  });
});
