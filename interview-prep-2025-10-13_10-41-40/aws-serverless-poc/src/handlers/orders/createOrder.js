const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');
const middy = require('@middy/core');
const httpJsonBodyParser = require('@middy/http-json-body-parser');
const httpErrorHandler = require('@middy/http-error-handler');
const validator = require('@middy/validator');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const sns = new AWS.SNS();
const stepFunctions = new AWS.StepFunctions();

const ORDERS_TABLE = process.env.ORDERS_TABLE;
const ORDER_EVENTS_TOPIC = process.env.ORDER_EVENTS_TOPIC;

const inputSchema = {
  type: 'object',
  properties: {
    body: {
      type: 'object',
      properties: {
        userId: { type: 'string' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              productId: { type: 'string' },
              quantity: { type: 'number', minimum: 1 },
              price: { type: 'number' }
            },
            required: ['productId', 'quantity', 'price']
          }
        },
        shippingAddress: {
          type: 'object',
          properties: {
            street: { type: 'string' },
            city: { type: 'string' },
            state: { type: 'string' },
            zipCode: { type: 'string' },
            country: { type: 'string' }
          },
          required: ['street', 'city', 'state', 'zipCode', 'country']
        }
      },
      required: ['userId', 'items', 'shippingAddress']
    }
  }
};

const createOrder = async (event) => {
  const { userId, items, shippingAddress } = event.body;
  
  // Calculate total amount
  const totalAmount = items.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);
  
  // Create order object
  const order = {
    id: uuidv4(),
    userId,
    items,
    shippingAddress,
    totalAmount,
    status: 'PENDING',
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  
  try {
    // Save order to DynamoDB
    await dynamodb.put({
      TableName: ORDERS_TABLE,
      Item: order,
      ConditionExpression: 'attribute_not_exists(id)'
    }).promise();
    
    // Start Step Function for order fulfillment
    await stepFunctions.startExecution({
      stateMachineArn: `arn:aws:states:${process.env.AWS_REGION}:${process.env.AWS_ACCOUNT_ID}:stateMachine:ecommerce-serverless-api-order-fulfillment-${process.env.STAGE}`,
      name: `order-${order.id}`,
      input: JSON.stringify(order)
    }).promise();
    
    // Publish order created event
    await sns.publish({
      TopicArn: `arn:aws:sns:${process.env.AWS_REGION}:${process.env.AWS_ACCOUNT_ID}:${ORDER_EVENTS_TOPIC}`,
      Message: JSON.stringify({
        eventType: 'ORDER_CREATED',
        order,
        timestamp: new Date().toISOString()
      }),
      MessageAttributes: {
        eventType: {
          DataType: 'String',
          StringValue: 'ORDER_CREATED'
        }
      }
    }).promise();
    
    return {
      statusCode: 201,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        message: 'Order created successfully',
        order
      })
    };
  } catch (error) {
    console.error('Error creating order:', error);
    
    // Publish order failed event
    await sns.publish({
      TopicArn: `arn:aws:sns:${process.env.AWS_REGION}:${process.env.AWS_ACCOUNT_ID}:${ORDER_EVENTS_TOPIC}`,
      Message: JSON.stringify({
        eventType: 'ORDER_FAILED',
        orderId: order.id,
        error: error.message,
        timestamp: new Date().toISOString()
      })
    }).promise();
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Failed to create order',
        message: error.message
      })
    };
  }
};

// Apply middleware
const handler = middy(createOrder)
  .use(httpJsonBodyParser())
  .use(validator({ inputSchema }))
  .use(httpErrorHandler());

module.exports = { handler };