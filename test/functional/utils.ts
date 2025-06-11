import { randomUUID } from 'node:crypto';

import {
  SNSClient,
  SubscribeCommand
} from '@aws-sdk/client-sns';
import {
  SQSClient,
  SetQueueAttributesCommand
} from '@aws-sdk/client-sqs';

/**
 * The SNS topic name to use for the tests.
 */
export const TOPIC_NAME = () => `test-topic-${randomUUID()}`;

/**
 * The SQS queue name to use for the tests.
 */
export const QUEUE_NAME = () => `test-queue-${randomUUID()}`;

/**
 * Initialize the SNS client.
 */
export const sns = new SNSClient({
  region: process.env.AWS_REGION,
  maxAttempts: 5
});

/**
 * Initialize the SQS client.
 */
export const sqs = new SQSClient({
  region: process.env.AWS_REGION,
  maxAttempts: 5
});

/**
 * Subscribes an SQS queue to an SNS topic with a filter policy.
 * @param topicArn - The ARN of the SNS topic to subscribe to.
 * @param queueUrl - The URL of the SQS queue to subscribe.
 * @param queueArn - The ARN of the SQS queue to subscribe.
 * @param policy - The filter policy to apply on the subscription.
 * @returns The subscription ARN.
 */
export const subscribe = async (
  topicArn: string,
  queueUrl: string,
  queueArn: string,
  policy: object
) => {
  // Add IAM permissions allowing the SNS topic to send messages to the SQS queue.
  await sqs.send(new SetQueueAttributesCommand({
    QueueUrl: queueUrl,
    Attributes: {
      Policy: JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: {
              Service: 'sns.amazonaws.com'
            },
            Action: 'SQS:SendMessage',
            Resource: queueArn,
            Condition: {
              ArnEquals: {
                'aws:SourceArn': topicArn
              }
            }
          }
        ]
      })
    }
  }));

  // Subscribe the SQS queue to the SNS topic with a filter policy.
  const subscription = await sns.send(new SubscribeCommand({
    TopicArn: topicArn,
    Protocol: 'sqs',
    Endpoint: queueArn,
    Attributes: {
      FilterPolicyScope: 'MessageBody',
      FilterPolicy: JSON.stringify(policy),
      RawMessageDelivery: 'true'
    }
  }));

  return (subscription.SubscriptionArn);
};
