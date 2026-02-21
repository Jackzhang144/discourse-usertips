# frozen_string_literal: true

RSpec.describe DiscourseUserTips::Registry do
  before { described_class.clear! }

  describe ".register" do
    it "stores and sorts tips by priority" do
      described_class.register(
        id: :low_priority,
        title_key: "js.discourse_usertips.low_priority.title",
        content_key: "js.discourse_usertips.low_priority.content",
        priority: 10
      )

      described_class.register(
        id: :high_priority,
        title_key: "js.discourse_usertips.high_priority.title",
        content_key: "js.discourse_usertips.high_priority.content",
        priority: 100
      )

      expect(described_class.tips.map { |tip| tip[:id] }).to eq(%w[high_priority low_priority])
    end

    it "assigns deterministic tip codes" do
      described_class.register(
        id: :first_tip,
        title_key: "js.discourse_usertips.first_tip.title",
        content_key: "js.discourse_usertips.first_tip.content"
      )

      described_class.register(
        id: :second_tip,
        title_key: "js.discourse_usertips.second_tip.title",
        content_key: "js.discourse_usertips.second_tip.content"
      )

      expect(described_class.tip_map).to eq({ "first_tip" => 10_000, "second_tip" => 10_001 })
    end
  end
end
