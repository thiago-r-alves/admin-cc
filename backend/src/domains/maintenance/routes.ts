import { Router } from 'express';
import { AuthenticatedRequest, authenticateToken, isAdmin } from '../../shared/auth';
import { getMaintenanceInventory, recordMaintenanceMovement } from './service';

export const maintenanceRouter = Router();

maintenanceRouter.get('/maintenance', authenticateToken, isAdmin, async (_req, res) => {
  try {
    const result = await getMaintenanceInventory();
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Erro ao carregar controle de manutenção:', error);
    return res.status(500).json({ message: 'Erro ao carregar controle de manutenção.' });
  }
});

maintenanceRouter.post('/maintenance/movements', authenticateToken, isAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const direction = req.body?.type;
    if (direction !== 'entrada' && direction !== 'saida') {
      return res.status(400).json({ message: 'Tipo de movimentação inválido.' });
    }

    const result = await recordMaintenanceMovement(direction, req.body?.numbers, req.userData?.userId);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Erro ao registrar movimentação de manutenção:', error);
    return res.status(500).json({ message: 'Erro ao registrar movimentação de manutenção.' });
  }
});
