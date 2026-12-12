// src/models/Client.ts
import mongoose, { Document, Schema } from 'mongoose';

export interface IClient extends Document {
  clientName: string;
  contactName: string;
  contactNumber: string;
  neighborhood: string;
  address: string;
  addressNumber: string;
  reference?: string;
  cnpjCpf?: string;
  email?: string;
  email2?: string;
  contactName2?: string;
  contactNumber2?: string;
  rgInscricaoEstadual?: string;
  city?: string;
  cep?: string; // ADICIONADO
  createdAt?: Date; // ADICIONADO
}

const ClientSchema: Schema = new Schema<IClient>({
  clientName: { type: String, required: true, trim: true },
  contactName: { type: String, required: true },
  contactNumber: { type: String, required: true },
  neighborhood: { type: String, required: true },
  address: { type: String, required: true },
  addressNumber: { type: String, required: true },
  reference: { type: String, trim: true, default: '' },
  cnpjCpf: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, default: '' },
  email2: { type: String, trim: true, default: '' },
  contactName2: { type: String, trim: true, default: '' },
  contactNumber2: { type: String, trim: true, default: '' },
  rgInscricaoEstadual: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  cep: { type: String, trim: true, default: '' }, // ADICIONADO
  createdAt: {
    type: Date,
    default: Date.now
  } // ADICIONADO
}, {
  timestamps: true
});

ClientSchema.index({ clientName: 1 });

export const ClientModel = mongoose.model<IClient>('Client', ClientSchema);
