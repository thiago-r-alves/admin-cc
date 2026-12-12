import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getBucket } from '../../gridfs';

export const filesRouter = Router();

const parseByteRange = (value: string, length: number) => {
  const match = value.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return null;

  let start: number;
  let end: number;
  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(length - suffixLength, 0);
    end = length - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
  }

  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= length || start > end) return null;
  return { start, end };
};

filesRouter.get('/files/:id', async (req, res) => {
  try {
    const bucket = getBucket();
    const id = new ObjectId(req.params.id);
    const files = await bucket.find({ _id: id }).toArray();

    if (!files || !files[0]) {
      return res.status(404).json({ message: 'Arquivo não encontrado' });
    }

    const file = files[0];
    const length = Number(file.length);
    res.setHeader('Content-Type', file.contentType || 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const range = parseByteRange(rangeHeader, length);
      if (!range) {
        res.setHeader('Content-Range', `bytes */${length}`);
        return res.status(416).end();
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${length}`);
      res.setHeader('Content-Length', range.end - range.start + 1);
      const rangeStream = bucket.openDownloadStream(id, { start: range.start, end: range.end + 1 });
      rangeStream.on('error', () => res.destroy());
      return rangeStream.pipe(res);
    }

    res.setHeader('Content-Length', length);
    const downloadStream = bucket.openDownloadStream(id);
    downloadStream.on('error', () => res.destroy());
    downloadStream.pipe(res);
  } catch {
    return res.status(400).json({ message: 'ID inválido' });
  }
});
