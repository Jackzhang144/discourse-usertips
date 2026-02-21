# frozen_string_literal: true

RSpec.describe DiscourseUserTips::Registry do
  before { described_class.clear! }

  describe ".register" do
    def register_tip(id, priority: 0)
      described_class.register(
        id: id,
        title_key: "js.discourse_usertips.#{id}.title",
        content_key: "js.discourse_usertips.#{id}.content",
        priority: priority
      )
    end

    it "stores and sorts tips by priority" do
      register_tip(:low_priority, priority: 10)
      register_tip(:high_priority, priority: 100)

      expect(described_class.tips.map { |tip| tip[:id] }).to eq(%w[high_priority low_priority])
    end

    it "keeps tip codes stable when overriding an existing tip" do
      register_tip(:first_tip, priority: 10)
      original_code = described_class.tip_map.fetch("first_tip")

      register_tip(:first_tip, priority: 1_000)

      expect(described_class.tip_map.fetch("first_tip")).to eq(original_code)
    end

    it "keeps existing tip codes stable regardless of registration order" do
      register_tip(:first_tip)
      register_tip(:second_tip)
      original_codes = described_class.tip_map.slice("first_tip", "second_tip")

      described_class.clear!

      register_tip(:new_tip)
      register_tip(:second_tip)
      register_tip(:first_tip)
      reordered_codes = described_class.tip_map.slice("first_tip", "second_tip")

      expect(reordered_codes).to eq(original_codes)
    end

    it "generates codes in the configured valid range" do
      register_tip(:first_tip)
      code = described_class.tip_map.fetch("first_tip")

      expect(code).to be >= DiscourseUserTips::Registry::STARTING_TIP_CODE
      expect(code).to be <= DiscourseUserTips::Registry::MAX_TIP_CODE
    end

    it "raises when two tip ids resolve to the same tip code" do
      allow(described_class).to receive(:deterministic_tip_code).and_return(10_000)

      register_tip(:first_tip)

      expect { register_tip(:second_tip) }.to raise_error(
        ArgumentError,
        "tip id 'second_tip' collides with existing tip id 'first_tip'"
      )
    end
  end
end
