import deepEqual from 'deep-equal';

import { strictEqual } from 'node:assert';
import { when } from '../../src/index.js';

import {
  describe,
  it,
  beforeEach,
  afterEach
} from 'node:test';
import {
  CreateTopicCommand,
  DeleteTopicCommand,
  UnsubscribeCommand,
  PublishCommand
} from '@aws-sdk/client-sns';
import {
  CreateQueueCommand,
  DeleteQueueCommand,
  GetQueueAttributesCommand,
  ReceiveMessageCommand
} from '@aws-sdk/client-sqs';
import {
  sns,
  sqs,
  TOPIC_NAME,
  QUEUE_NAME,
  subscribe
} from './utils.js';

describe('AWS SNS Composite Policy Creation', () => {

  /**
   * The SNS topic created for the tests.
   */
  let topicArn: string | undefined;

  /**
   * The SQS queue URL created for the tests.
   */
  let queueUrl: string | undefined;

  /**
   * The SQS queue ARN created for the tests.
   */
  let queueArn: string | undefined;

  /**
   * The subscription ARN created for the tests.
   */
  let subscriptionArn: string | undefined;

  /**
   * Sets up the functional test environment before each test.
   */
  beforeEach(async () => {
    // Create a new SNS topic before each test.
    topicArn = (await sns.send(new CreateTopicCommand({
      Name: TOPIC_NAME()
    }))).TopicArn;

    // Create a new SQS queue to subscribe to the SNS topic.
    queueUrl = (await sqs.send(new CreateQueueCommand({
      QueueName: QUEUE_NAME()
    }))).QueueUrl;

    // Get the ARN of the SQS queue.
    queueArn = (await sqs.send(new GetQueueAttributesCommand({
      QueueUrl: queueUrl,
      AttributeNames: ['QueueArn']
    }))).Attributes?.QueueArn;

    console.log(`Created SNS topic: ${topicArn}`);
    console.log(`Created SQS queue: ${queueUrl}`);
  });

  /**
   * Cleans up the functional test environment after each test.
   */
  afterEach(async () => {
    // If a subscription was created, unsubscribe it.
    if (subscriptionArn) {
      await sns.send(new UnsubscribeCommand({
        SubscriptionArn: subscriptionArn
      }));
    }

    // Delete the SNS topic after each test.
    if (topicArn) {
      await sns.send(new DeleteTopicCommand({
        TopicArn: topicArn
      }));
    }

    // Delete the SQS queue after each test.
    if (queueUrl) {
      await sqs.send(new DeleteQueueCommand({
        QueueUrl: queueUrl
      }));
    }
  });

  /**
   * Should be able to apply a composite condition with an AND operator on an SNS topic subscription.
   */
  it('should be able to apply a composite condition with an AND operator', async () => {
    const conditional = when('foo.bar')
      .equals('bar')
      .and(when('foo.baz').not().equals('baz'));

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // The payload to send.
    const payload = {
      foo: {
        bar: 'bar',
        baz: 'bar'
      }
    };

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify(payload)
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, 1, 'Expected one message to be received');
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match');
  });

  /**
   * Should be able to apply a composite condition with multiple AND operators on an SNS topic subscription.
   */
  it('should be able to apply a composite condition with multiple AND operators', async () => {
    const conditional = when('foo')
      .equals('foo')
      .and(when('bar.baz').not().equals('baz'))
      .and(when('bar.qux').between(10, 20));

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // The payload to send.
    const payload = {
      foo: 'foo',
      bar: {
        baz: 'bar',
        qux: 15
      }
    };

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify(payload)
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, 1, 'Expected one message to be received');
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match');
  });

  /**
   * Verify whether a complex condition with multiple AND operators
   * works with an incorrect payload.
   */
  it('should be able to apply complex conditions on different subjects', async () => {
    const conditional = when('data.properties.attrs.value')
      .between(10, 100)
      .and(when('data.properties.attrs.value2').lt(100))
      .and(when('data.properties.attrs.kind').equals('text'));

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // The payload to send.
    const payload = {
      data: {
        properties: {
          attrs: {
            // Invalid value, should not match the condition.
            value: 200,
            value2: 99,
            kind: 'text'
          }
        }
      }
    };

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify(payload)
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, undefined, 'Expected no messages to be received');
  });

  /**
   * Should be able to create a composite condition with an OR operator on an SNS topic subscription.
   */
  it('should be able to apply a composite condition with an OR operator', async () => {
    const conditional = when('foo.bar')
      .equals('bar')
      .or(when('foo.baz').not().equals('baz'));

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // The payload to send.
    const payload = {
      foo: {
        bar: 'bar',
        baz: 'baz'
      }
    };

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify(payload)
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, 1, 'Expected one message to be received');
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match');
  });

  /**
   * Should be able to create composite conditions with multiple OR operators on an SNS topic subscription.
   */
  it('should be able to apply a composite condition with multiple OR operators', async () => {
    const conditional = when('foo')
      .equals('foo')
      .or(when('bar.baz').not().equals('baz'))
      .or(when('bar.qux').between(10, 20));

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // The payload to send.
    const payload = {
      foo: 'foo',
      bar: {
        baz: 'bar',
        qux: 15
      }
    };

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify(payload)
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, 1, 'Expected one message to be received');
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match');
  });

  /**
   * Verify whether a complex condition with multiple OR operators
   * works with an incorrect payload on an SNS topic subscription.
   */
  it('should be able to apply complex conditions with multiple OR operators', async () => {
    const conditional = when('foo')
      .equals('foo')
      .or(when('bar.baz').not().equals('baz'))
      .or(when('bar.qux').between(10, 20));

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify({
        foo: 'foo2',
        bar: {
          baz: 'baz',
          qux: 21
        }
      })
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, undefined, 'Expected no messages to be received');
  });

  /**
   * Should be able to apply nested conditions with multiple OR and AND operators on different subjects on an SNS topic subscription.
   */
  it('should be able to apply nested conditions with multiple OR and AND operators', async () => {
    const conditional = when('data.properties.attrs.value')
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

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // The payload to send.
    const payload = {
      data: {
        properties: {
          attrs: {
            value: 42,
            value2: 'foo',
            value3: 99,
            type: 'text'
          }
        }
      }
    };

    // Publish a test message to the SNS topic.
    await sns.send(new PublishCommand({
      TopicArn: topicArn!,
      Message: JSON.stringify(payload)
    }));

    // Wait for the message to be delivered to the SQS queue.
    console.log(`Waiting for message to be received in SQS queue: ${queueUrl}`);
    const messages = await sqs.send(new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 5,
      WaitTimeSeconds: 5
    }));

    strictEqual(messages.Messages?.length, 1, 'Expected one message to be received');
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match');
  });
});
