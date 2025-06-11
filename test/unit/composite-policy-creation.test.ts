import deepEqual from 'deep-equal';

import { strictEqual, throws } from 'node:assert';
import { describe, it } from 'node:test';
import { when } from '../../src/index.js';

describe('Composite SNS Policy', () => {

  /**
   * Composite AND operator.
   */
  it('should be able to create a composite condition with an AND operator', () => {
    const value = {
      'foo': {
        'bar': ['bar'],
        'baz': [{
          'anything-but': ['qux']
        }]
      }
    };

    // Create the condition.
    const condition = when('foo.bar')
      .equals('bar')
      .and(when('foo.baz').not().equals('qux'));
    
    strictEqual(deepEqual(condition.value(), value), true);
  });
  
  /**
   * Composite conditions with AND operator on different subjects.
   */
  it('should be able to create multiple conditions with AND operator on different subjects', () => {
    const value = {
      'foo': ['foo'],
      'bar': {
        'baz': [{
          'anything-but': ['baz']
        }],
        'qux': [{
          'numeric': [
            '>=',
            10,
            '<=',
            20
          ]
        }]
      }
    };

    // Create the condition.
    const condition = when('foo')
      .equals('foo')
      .and(when('bar.baz').not().equals('baz'))
      .and(when('bar.qux').between(10, 20));

    strictEqual(deepEqual(condition.value(), value), true);
  });

  /**
   * Composite condition on the same subject.
   */
  it('should not be able to create a composite condition on the same subject', () => {
    throws(() => {
      when('foo.bar')
        .equals('bar')
        .and(when('foo.bar').not().equals('baz'));
    });
  });

  /**
   * Complex conditions on different subjects.
   */
  it('should be able to create complex conditions', () => {
    const statement1 = when('data.metadata.properties.kind')
      .not()
      .includes('text', 'image')
      .and(when('data.metadata.properties.attrs.value').between(0, 10));
    
    strictEqual(deepEqual(statement1.value(), {
      data: {
        metadata: {
          properties: {
            attrs: {
              'value': [{
                'numeric': [
                  '>=',
                  0,
                  '<=',
                  10
                ]
              }]
            },
            kind: [{
              'anything-but': ['text', 'image']
            }]
          }
        }
      }
    }), true);

    const statement2 = when('data.metadata.properties.attrs.value')
      .between(10, 100)
      .and(when('data.metadata.properties.attrs.value2').lt(100))
      .and(when('data.metadata.properties.attrs.kind').equals('text'));

    strictEqual(deepEqual(statement2.value(), {
      data: {
        metadata: {
          properties: {
            attrs: {
              'kind': ['text'],
              'value': [{
                'numeric': [
                  '>=',
                  10,
                  '<=',
                  100
                ]
              }],
              'value2': [{
                'numeric': [
                  '<',
                  100
                ]
              }]
            }
          }
        }
      }
    }), true);
  });

  /**
   * Composite conditions on nested value properties.
   */
  it('should not be able to create composite conditions on nested value properties', () => {
    throws(() => {
      when('foo.bar')
        .equals('bar')
        // Here `foo.bar` is a value, and we are referencing `foo.bar.baz` which is a nested subject
        // on an already existing value. This should throw an error.
        .and(when('foo.bar.baz').not().equals('qux'));
    });
  });

  /**
   * Composite conditions on nested subjects.
   */
  it('should be able to create composite conditions on nested subjects', () => {
    const value = {
      "foo2": [
        "foo"
      ],
      "foo": {
        "bar": [
          "bar"
        ],
        "baz": [
          {
            "anything-but": [
              "baz"
            ]
          }
        ],
        "qux": [
          "qux",
          "foo"
        ],
        "foo": [
          {
            "prefix": "foo"
          }
        ]
      },
      "qux": [
        {
          "numeric": [
            ">=",
            10,
            "<=",
            20
          ]
        }
      ]
    };

    // Create the condition.
    const condition = when('foo.bar')
      .equals('bar')
      .and(when('foo2').equals('foo'))
      .and(
        when('foo.baz')
          .not()
          .equals('baz')
          .and(
            when('qux')
              .between(10, 20)
              .and(
                when('foo.qux').includes('qux', 'foo')
              )
          )
          .and(
            when('foo.foo').startsWith('foo')
          )
      );

    strictEqual(deepEqual(condition.value(), value), true);
  });

  /**
   * Composite conditions with the OR operator.
   */
  it('should be able to create composite conditions with the OR operator', () => {
    const value = {
      "$or": [
        {
          "foo": [
            "foo"
          ]
        },
        {
          "bar": {
            "baz": [
              {
                "anything-but": [
                  "baz"
                ]
              }
            ]
          }
        }
      ]
    };

    // Create the condition.
    const condition = when('foo')
      .equals('foo')
      .or(when('bar.baz').not().equals('baz'));
    strictEqual(deepEqual(condition.value(), value), true);
  });

  /**
   * Composite conditions with multiple OR operators.
   */
  it('should be able to create composite conditions with multiple OR operators', () => {
    const value_1 = {
      "$or": [
        {
          "foo": [
            "foo"
          ]
        },
        {
          "baz": [
            {
              "anything-but": [
                "baz"
              ]
            }
          ],
        },
        {
          "qux": [
            {
              "numeric": [
                ">=",
                10,
                "<=",
                20
              ]
            }
          ]
        }
      ]
    };

    const value_2 = {
      "data": {
        "$or": [
          { "type": ["foo"] },
          { "status": ["active"] },
          { "user": ["guest"] }
        ]
      }
    };

    // Create the condition with multiple OR operators for top-level subjects.
    const condition_1 = when('foo')
      .equals('foo')
      .or(when('baz').not().equals('baz'))
      .or(when('qux').between(10, 20));
    strictEqual(deepEqual(condition_1.value(), value_1), true);

    // Create the condition with multiple OR operators for nested subjects.
    const condition_2 = when('data.type')
      .equals('foo')
      .or(when('data.status').equals('active'))
      .or(when('data.user').equals('guest'));
    strictEqual(deepEqual(condition_2.value(), value_2), true);
  });

  /**
   * Composite conditions with nested OR operators.
   */
  it('should be able to create composite conditions with nested OR operators', () => {
    const value = {
      "data": {
        "$or": [{
          "type": ["foo"],
        }, {
          "$or": [{
            "type": ["bar"]
          }, {
            "status": ["active"]
          }]
        }]
      }
    };

    // Create the condition.
    const condition = when('data.type')
      .equals('foo')
      .or(
        when('data.type')
          .equals('bar')
          .or(when('data.status').equals('active'))
      );
    
    strictEqual(deepEqual(condition.value(), value), true);
  });

  /**
   * Composite conditions with AND and OR operators.
   */
  it('should be able to create composite conditions with AND and OR operators', () => {
    const value = {
      "data": {
        "value": [
          "foo"
        ],
        "$or": [
          {
            "type": [
              "bar"
            ]
          },
          {
            "status": [
              "active"
            ]
          }
        ]
      }
    };

    // Create the condition.
    const condition = when('data.value')
      .equals('foo')
      .and(
        when('data.type')
          .equals('bar')
          .or(
            when('data.status').equals('active')
          )
      );

    strictEqual(deepEqual(condition.value(), value), true);
  });

  /**
   * Multi-level composite conditions with AND and OR operators.
   */
  it('should be able to create multi-level composite conditions with AND and OR operators', () => {
    const value = {
      "data": {
        "properties": {
          "attrs": {
            "value": [
              {
                "numeric": [
                  ">=",
                  10,
                  "<=",
                  100
                ]
              }
            ],
            "$or": [
              {
                "value2": [
                  {
                    "anything-but": [
                      "foo",
                      "bar"
                    ]
                  }
                ]
              },
              {
                "$or": [
                  {
                    "value3": [
                      {
                        "numeric": [
                          "<",
                          100
                        ]
                      }
                    ]
                  },
                  {
                    "type": [
                      "text"
                    ]
                  }
                ]
              }
            ]
          }
        }
      }
    };

    // Create the condition.
    const condition = when('data.properties.attrs.value')
      .between(10, 100)
      .and(
        when('data.properties.attrs.value2')
          .not()
          .includes('foo', 'bar')
          .or(
            when('data.properties.attrs.value3')
              .lt(100)
              .or(
                when('data.properties.attrs.type')
                  .equals('text')
              )
          )
      );

    strictEqual(deepEqual(condition.value(), value), true);
  });
});

