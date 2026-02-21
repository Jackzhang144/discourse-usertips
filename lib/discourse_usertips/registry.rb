# frozen_string_literal: true

module ::DiscourseUserTips
  class Registry
    STARTING_TIP_CODE = 10_000

    class << self
      def register(
        id:,
        title_key:,
        content_key:,
        priority: 0,
        placement: nil,
        trigger_selector: nil,
        button_label_key: nil,
        show_skip_button: true,
        metadata: {}
      )
        tip_id = normalize_tip_id(id)

        definition = {
          id: tip_id,
          title_key: title_key,
          content_key: content_key,
          priority: priority.to_i,
          placement: placement,
          trigger_selector: trigger_selector,
          button_label_key: button_label_key,
          show_skip_button: show_skip_button,
          metadata: normalize_metadata(metadata),
        }.compact

        mutex.synchronize do
          registered_tips[tip_id] = definition
          @version = (@version || 1) + 1
        end

        definition
      end

      def tips
        mutex.synchronize do
          registered_tips.values.sort_by { |tip| [-tip[:priority], tip[:id]] }.map(&:dup)
        end
      end

      def tip_map
        tips.each_with_index.to_h do |tip, index|
          [tip[:id], STARTING_TIP_CODE + index]
        end
      end

      def version
        @version ||= 1
      end

      def clear!
        mutex.synchronize do
          @registered_tips = {}
          @version = 1
        end
      end

      private

      def registered_tips
        @registered_tips ||= {}
      end

      def mutex
        @mutex ||= Mutex.new
      end

      def normalize_tip_id(id)
        value = id.to_s.strip

        raise ArgumentError, "tip id must be present" if value.blank?

        if value !~ /\A[a-z0-9_]+\z/
          raise ArgumentError, "tip id must use lowercase letters, numbers, and underscores"
        end

        value
      end

      def normalize_metadata(metadata)
        return {} if metadata.blank?

        if !metadata.is_a?(Hash)
          raise ArgumentError, "metadata must be a Hash"
        end

        metadata.deep_stringify_keys
      end
    end
  end
end
