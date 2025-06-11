import deepEqual from 'deep-equal';

import { strictEqual } from 'node:assert';
import { cidr4, when } from '../../src/index.js';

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

describe('AWS SNS Simple Policy Creation', () => {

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
   * Should be able to apply a simple string equality filter to an SNS topic subscription.
   */
  it('should be able to apply a simple string equality filter', async () => {
    const conditional = when('foo').equals('text');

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
      foo: 'text'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple numeric equality filter to an SNS topic subscription.
   */
  it('should be able to apply a simple numeric equality filter', async () => {
    const conditional = when('foo').equals(42);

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
      foo: 42
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple boolean equality filter to an SNS topic subscription.
   */
  it('should be able to apply a simple boolean equality filter', async () => {
    const conditional = when('foo').equals(true);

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
      foo: true
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple null equality filter to an SNS topic subscription.
   */
  it('should be able to apply a simple null equality filter', async () => {
    const conditional = when('foo').equals(null);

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
      foo: null
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple not equal filter to an SNS topic subscription.
   */
  it('should be able to apply a simple not equal filter', async () => {
    const conditional = when('foo').not().equals('bar');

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
      foo: 'foo'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple equal ignore case filter to an SNS topic subscription.
   */
  it('should be able to apply a simple equal ignore case filter', async () => {
    const conditional = when('foo').equalsIgnoreCase('TEXT');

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
      foo: 'text'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple string includes filter to an SNS topic subscription.
   */
  it('should be able to apply a simple string includes filter', async () => {
    const conditional = when('foo').includes('foo', 'bar');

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
      foo: 'bar'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple string not includes filter to an SNS topic subscription.
   */
  it('should be able to apply a simple string not includes filter', async () => {
    const conditional = when('foo').not().includes('bar', 'baz');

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
      foo: 'foo'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple numeric includes filter to an SNS topic subscription.
   */
  it('should be able to apply a simple numeric includes filter', async () => {
    const conditional = when('foo').includes(1, 2, 3);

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
      foo: 2
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple numeric not includes filter to an SNS topic subscription.
   */
  it('should be able to apply a simple numeric not includes filter', async () => {
    const conditional = when('foo').not().includes(4, 5, 6);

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
      foo: 3
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply simple boolean includes filter to an SNS topic subscription.
   */
  it('should be able to apply simple boolean includes filter', async () => {
    const conditional = when('foo.kind').includes(true, 10);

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
        kind: true
      }
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply simple bounded numeric range filters to an SNS topic subscription.
   */
  it('should be able to apply simple bounded numeric range filters', async () => {
    const conditional = when('foo').gt(1);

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
      foo: 1
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
   * Should be able to apply simple negated bounded numeric range filters to an SNS topic subscription.
   */
  it('should be able to apply simple negated bounded numeric range filters', async () => {
    const conditional = when('foo').not().gt(1);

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
      foo: 1
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply simple existence conditions to an SNS topic subscription.
   */
  it('should be able to apply simple existence conditions', async () => {
    const conditional = when('foo').exists();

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
      foo: 'bar'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple non-existence condition to an SNS topic subscription.
   */
  it('should be able to apply a simple non-existence condition', async () => {
    const conditional = when('foo').not().exists();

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
      foo: 'bar'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
   * Should be able to apply a simple string prefix filter to an SNS topic subscription.
   */
  it('should be able to apply a simple string prefix filter', async () => {
    const conditional = when('foo').startsWith('bar');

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
      foo: 'bar-baz'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple string not prefix filter to an SNS topic subscription.
   */
  it('should be able to apply a simple string not prefix filter', async () => {
    const conditional = when('foo').not().startsWith('bar');

    // Apply the filter policy on the subscription
    // between the SNS topic and SQS queue.
    subscriptionArn = await subscribe(
      topicArn!,
      queueUrl!,
      queueArn!,
      conditional.value()
    );

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
      Message: JSON.stringify({
        foo: 'bar-baz'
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
   * Should be able to apply a simple string suffix filter to an SNS topic subscription.
   */
  it('should be able to apply a simple string suffix filter', async () => {
    const conditional = when('foo').endsWith('baz');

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
      foo: 'bar-baz'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });

  /**
   * Should be able to apply a simple CIDR filter to an SNS topic subscription.
   */
  it('should be able to apply a simple CIDR filter', async () => {
    const conditional = when('ip').matches(cidr4('192.168.1.0/24'));
    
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
      ip: '192.168.1.1'
    };

    // Publish a test message to the SNS topic.
    sns.send(new PublishCommand({
      TopicArn: topicArn,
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
    strictEqual(deepEqual(JSON.parse(messages.Messages?.[0].Body || '{}'), payload), true, 'Expected message body to match the payload');
  });
});
