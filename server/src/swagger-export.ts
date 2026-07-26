import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function exportSwagger() {

  const app = await NestFactory.create(AppModule, { logger: false });

  const config = new DocumentBuilder()
    .setTitle('Globalcloud API')
    .setDescription('The Globalcloud API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);

  // server/src -> server -> repo root -> swagger/swagger.json. The client's
  // orval.config.ts reads this same relative path so both apps can share the
  // OpenAPI doc without a Docker volume in the non-Docker dev flow too.
  const outputPath = resolve(__dirname, '../../swagger/swagger.json');
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(document, null, 2));
  console.log(`Swagger JSON written to ${outputPath}`);

  await app.close();
  process.exit(0);
}

exportSwagger().catch((error) => {
  console.error(error);
  process.exit(1);
});
