/* eslint-disable @typescript-eslint/no-unused-vars */
import type { Db, MongoClient } from 'mongodb';

module.exports = {
  async up(db: Db, client: MongoClient) {
    // await db.collection('sample_items').updateOne(
    //   { key: 'seed_sample_1' },
    //   {
    //     $setOnInsert: {
    //       key: 'seed_sample_1',
    //       value: 'sample_value_1',
    //       createdAt: new Date(),
    //       updatedAt: new Date(),
    //     },
    //   },
    //   { upsert: true },
    // );
  },

  async down(db: Db, client: MongoClient) {
    // await db.collection('sample_items').deleteOne({ key: 'seed_sample_1' });
  },
};
