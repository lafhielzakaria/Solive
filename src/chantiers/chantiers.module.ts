import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../schemas/User/user.js';
import { Chantier, ChantierSchema } from '../schemas/Chantier/chantier.js';
import { ChantiersController } from './chantiers.controller.js';
import { ChantiersService } from './chantiers.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Chantier.name, schema: ChantierSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [ChantiersController],
  providers: [ChantiersService],
  exports: [ChantiersService],
})
export class ChantiersModule {}
