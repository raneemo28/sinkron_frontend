const mockExpoSpeech = {
  speak: jest.fn(),
  stop: jest.fn(),
  isAvailable: jest.fn(() => Promise.resolve(true)),
};

module.exports = mockExpoSpeech;
