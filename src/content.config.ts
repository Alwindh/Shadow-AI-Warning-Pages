import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { profileSchema } from './config/schema';

/** One YAML file per kind of warning page, validated at build time. */
const profiles = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './profiles' }),
  schema: profileSchema,
});

export const collections = { profiles };
