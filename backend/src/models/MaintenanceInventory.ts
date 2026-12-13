import mongoose, { Document, Schema } from 'mongoose';

export type MaintenanceEventType = 'initial' | 'entrada' | 'saida';

export interface IMaintenanceEvent {
  _id?: mongoose.Types.ObjectId;
  type: MaintenanceEventType;
  quantity: number;
  numbers: string[];
  createdAt: Date;
  createdBy?: string;
}

export interface IMaintenanceInventory extends Document {
  key: string;
  unidentifiedCount: number;
  activeNumbers: string[];
  events: IMaintenanceEvent[];
  revision: number;
}

const MaintenanceEventSchema = new Schema<IMaintenanceEvent>(
  {
    type: { type: String, enum: ['initial', 'entrada', 'saida'], required: true },
    quantity: { type: Number, min: 0, required: true },
    numbers: { type: [String], default: [] },
    createdAt: { type: Date, required: true, default: Date.now },
    createdBy: { type: String, required: false },
  },
  { _id: true },
);

const MaintenanceInventorySchema = new Schema<IMaintenanceInventory>(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    unidentifiedCount: { type: Number, min: 0, required: true, default: 29 },
    activeNumbers: { type: [String], default: [] },
    events: { type: [MaintenanceEventSchema], default: [] },
    revision: { type: Number, min: 0, required: true, default: 0 },
  },
  { timestamps: true },
);

export const MaintenanceInventoryModel = mongoose.model<IMaintenanceInventory>(
  'MaintenanceInventory',
  MaintenanceInventorySchema,
);
