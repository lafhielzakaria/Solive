import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { ChantiersModule } from './chantiers/chantiers.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'zakariapass',
      serviceId: 'solive',
    }),
    MongooseModule.forRoot(
      process.env.MONGODB_URI ??
        'mongodb://admin:password123@localhost:27018/mydatabase?authSource=admin',
    ),
    AuthModule,
    UsersModule,
    ChantiersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
