import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { MongooseModule } from '@nestjs/mongoose';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'zakariapass',
      serviceId: 'solive',
    }),
    MongooseModule.forRoot(
      'mongodb://admin:password123@localhost:27018/mydatabase?authSource=admin'
    )
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }