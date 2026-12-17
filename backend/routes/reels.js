import { Router } from 'express';
import mongoose from 'mongoose';
import { AppealSignature } from '../models/appealSignature.js';
import { Reel } from '../models/reel.js';

export function createReelsRouter(voter) {
  const reels = Router();
  reels.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  reels.get('/', async (request, response) => {
    const voterHash = voter.issue(request, response);
    const items = await Reel.find().sort({ _id: 1 }).lean();
    const votes = await AppealSignature.find({ voterHash, reelId: { $in: items.map(({ _id }) => _id) } })
      .select('reelId -_id').lean();
    const voted = new Set(votes.map(({ reelId }) => String(reelId)));
    response.json(items.map((item) => ({ ...item, endorsed: voted.has(String(item._id)) })));
  });

  reels.patch('/:id/endorse', async (request, response) => {
    const { id } = request.params;
    if (!mongoose.isObjectIdOrHexString(id)) return response.status(400).json({ error: 'ID video không hợp lệ.' });
    const voterHash = voter.read(request);
    if (!voterHash) return response.status(400).json({ error: 'Hãy mở lại danh sách clip trước khi ký.' });

    try {
      const updated = await mongoose.connection.transaction(async (session) => {
        const reel = await Reel.findByIdAndUpdate(id, { $inc: { endorsements: 1 } }, { new: true, session });
        if (!reel) return null;
        await AppealSignature.create([{ reelId: id, voterHash }], { session });
        return reel;
      });
      if (!updated) return response.status(404).json({ error: 'Không tìm thấy video.' });
      response.json({ ...updated.toObject(), endorsed: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const reel = await Reel.findById(id).select('endorsements').lean();
      response.status(409).json({ error: 'Bạn đã ký cho clip này.', endorsements: reel?.endorsements, endorsed: true });
    }
  });
  return reels;
}
