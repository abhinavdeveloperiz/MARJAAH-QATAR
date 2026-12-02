import { Module, forwardRef } from '@nestjs/common';
import { BrandsService } from './brands.service';
import { BrandsController } from './brands.controller';
import { UploadModule } from '../upload/upload.module';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [UploadModule, forwardRef(() => ProductsModule)],
  providers: [BrandsService],
  controllers: [BrandsController],
  exports: [BrandsService],
})
export class BrandsModule {}
