import { Router, type RequestHandler } from 'express';
import { authenticateToken, isAdmin } from '../../shared/auth';
import { upload } from '../../shared/upload';
import {
  changeOrderClient,
  correctPendingOrder,
  createOrder,
  deleteOrder,
  listOrders,
  updateOrder,
} from './service';
import { invalidateOperationalQueryCaches } from '../../shared/queryCache';

const invalidateOnSuccess = (status: number) => {
  if (status < 400) invalidateOperationalQueryCaches();
};

export const ordersRouter = Router();

const uploadObservationFiles: RequestHandler = (req, res, next) => {
  upload.array('observationFiles', 10)(req, res, (error) => {
    if (!error) return next();
    const code = (error as { code?: string }).code;
    const status = code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = code === 'LIMIT_FILE_SIZE'
      ? 'Cada arquivo da observação pode ter no máximo 20 MB.'
      : code === 'LIMIT_FILE_COUNT'
        ? 'Envie no máximo 10 arquivos na observação.'
        : 'Não foi possível receber os arquivos da observação.';
    return res.status(status).json({ message });
  });
};

ordersRouter.post('/orders', authenticateToken, isAdmin, uploadObservationFiles, async (req, res) => {
  try {
    let payload = req.body as Record<string, unknown>;
    if (typeof req.body?.payload === 'string') {
      try {
        payload = JSON.parse(req.body.payload) as Record<string, unknown>;
      } catch {
        return res.status(400).json({ message: 'Dados do pedido inválidos.' });
      }
    }
    const files = Array.isArray(req.files) ? req.files as Express.Multer.File[] : [];
    const result = await createOrder(payload, files);
    invalidateOnSuccess(result.status);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erro ao criar pedido' });
  }
});

ordersRouter.get('/orders', authenticateToken, isAdmin, async (_req, res) => {
  try {
    const orders = await listOrders();
    return res.status(200).json(orders);
  } catch (error) {
    console.error('Erro ao buscar pedidos:', error);
    return res.status(500).json({ message: 'Erro interno do servidor.' });
  }
});

ordersRouter.patch('/orders/:id/change-client', authenticateToken, isAdmin, async (req, res) => {
  try {
    const result = await changeOrderClient(req.params.id, String(req.body?.clientId || ''));
    invalidateOnSuccess(result.status);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Erro ao corrigir cliente do pedido:', error);
    return res.status(500).json({ message: 'Erro ao corrigir cliente do pedido.' });
  }
});

ordersRouter.patch('/orders/:id/correction', authenticateToken, isAdmin, async (req, res) => {
  try {
    const result = await correctPendingOrder(req.params.id, req.body);
    invalidateOnSuccess(result.status);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Erro ao corrigir pedido:', error);
    return res.status(500).json({ message: 'Erro ao corrigir pedido.' });
  }
});

ordersRouter.patch('/orders/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const result = await updateOrder(req.params.id, req.body);
    invalidateOnSuccess(result.status);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erro ao atualizar pedido' });
  }
});

ordersRouter.delete('/orders/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const result = await deleteOrder(req.params.id);
    invalidateOnSuccess(result.status);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Erro ao excluir pedido:', error);
    return res.status(500).json({ message: 'Erro interno do servidor.' });
  }
});
