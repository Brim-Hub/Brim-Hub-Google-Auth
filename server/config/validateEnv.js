const Joi = require('joi');

const envSchema = Joi.object({
  PORT: Joi.number().default(4000),
  CLIENT_URL: Joi.string().uri().required(),
  MONGO_URI: Joi.string().required(),
  SESSION_SECRET: Joi.string().min(32).required(),
  GOOGLE_CLIENT_ID: Joi.string().required(),
  GOOGLE_CLIENT_SECRET: Joi.string().required(),
  NODE_ENV: Joi.string().valid('development', 'production').default('development'),
}).unknown();

const { value: env, error } = envSchema.validate(process.env);

if (error) {
  console.error('❌ Invalid .env config:', error.message);
  process.exit(1);
}

module.exports = env;
