import { defineConfig } from "prisma/config";
import { PrismaPg } from "@prisma/adapter-pg";
import * as dotenv from "dotenv";

dotenv.config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL as string,
  },
  migrate: {
    adapter: async () => {
      return new PrismaPg({
        connectionString: process.env.DATABASE_URL as string,
      });
    },
  },
});