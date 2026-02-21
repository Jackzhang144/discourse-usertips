# frozen_string_literal: true

# name: discourse-usertips
# about: APIs for building custom user tips flows in Discourse.
# version: 0.1
# authors: Jack Zhang
# url: https://github.com/jackzhang/discourse-usertips

enabled_site_setting :discourse_usertips_enabled

module ::DiscourseUserTips
  PLUGIN_NAME = "discourse-usertips"
end

require_relative "lib/discourse_usertips/engine"
require_relative "lib/discourse_usertips/registry"

after_initialize do
  add_to_serializer(
    :site,
    :discourse_usertips,
    include_condition: -> { SiteSetting.discourse_usertips_enabled? },
  ) do
    {
      tips: DiscourseUserTips::Registry.tips,
      tip_map: DiscourseUserTips::Registry.tip_map,
      version: DiscourseUserTips::Registry.version,
    }
  end

  next if ::Plugin::Instance.method_defined?(:register_user_tip)

  ::Plugin::Instance.class_eval do
    def register_user_tip(id, **options)
      DiscourseUserTips::Registry.register(id: id, **options)
    end
  end
end
