import mongoose from 'mongoose';
const wsUserMapSchema = new mongoose.Schema({
  UserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref:"user",
    required: true
  },
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref:"workspace",
    required: true
  }
});

const Map = mongoose.model('wsUserMap', wsUserMapSchema, 'wsUserMap');
export default Map; 