# frozen_string_literal: true

require "zlib"

module ::DiscourseUserTips
  class Registry
    STARTING_TIP_CODE = 10_000
    MAX_TIP_CODE = 2_147_483_647
    TIP_CODE_RANGE = MAX_TIP_CODE - STARTING_TIP_CODE + 1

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
          ensure_tip_code!(tip_id)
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
        mutex.synchronize do
          registered_tips.values.sort_by { |tip| [-tip[:priority], tip[:id]] }.to_h do |tip|
            [tip[:id], tip_codes[tip[:id]]]
          end
        end
      end

      def version
        @version ||= 1
      end

      def clear!
        mutex.synchronize do
          @registered_tips = {}
          @tip_codes = {}
          @code_to_tip_id = {}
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

      def tip_codes
        @tip_codes ||= {}
      end

      def code_to_tip_id
        @code_to_tip_id ||= {}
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

      def ensure_tip_code!(tip_id)
        return if tip_codes.key?(tip_id)

        code = deterministic_tip_code(tip_id)
        existing_tip_id = code_to_tip_id[code]

        if existing_tip_id && existing_tip_id != tip_id
          raise ArgumentError, "tip id '#{tip_id}' collides with existing tip id '#{existing_tip_id}'"
        end

        tip_codes[tip_id] = code
        code_to_tip_id[code] = tip_id
      end

      def deterministic_tip_code(tip_id)
        STARTING_TIP_CODE + (Zlib.crc32(tip_id) % TIP_CODE_RANGE)
      end
    end
  end
end
