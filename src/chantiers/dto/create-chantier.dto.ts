import { ChantierStatus } from '../../schemas/Chantier/chantierStatus.js';

export class CreateChantierDto {
  nom!: string;
  description?: string;
  ville!: string;
  dateDebut!: string;
  dateFin!: string;
  statut?: ChantierStatus;
  chefChantierId?: string | null;
}
