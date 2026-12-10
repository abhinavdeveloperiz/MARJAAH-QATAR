import { Module } from '@nestjs/common';
import { SsrController } from './ssr.controller';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [ProductsModule],
  controllers: [SsrController],
})
export class SsrModule {}
