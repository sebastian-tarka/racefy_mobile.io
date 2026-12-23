import { ApiBase } from './base';
import { AuthMixin } from './auth';
import { PostsMixin } from './posts';
import { ActivitiesMixin } from './activities';
import { EventsMixin } from './events';
import { UsersMixin } from './users';
import { TrainingMixin } from './training';
import { MessagingMixin } from './messaging';
import { MiscMixin } from './misc';
import { SubscriptionMixin } from './subscription';
import { InsightsMixin } from './insights';
import { TeamsMixin } from './teams';
import { PrivacyZonesMixin } from './privacyZones';
import { FeedbackMixin } from './feedback';
import { RoutesMixin } from './routes';
import { ReportsMixin } from './reports';
import { GoalsMixin } from './goals';
import { LiveMixin } from './live';
import { WorkoutsMixin } from './workouts';
import { RacesMixin } from './races';

class ApiService extends WorkoutsMixin(
  LiveMixin(
    GoalsMixin(
      ReportsMixin(
        RoutesMixin(
          FeedbackMixin(
            PrivacyZonesMixin(
              TeamsMixin(
                InsightsMixin(
                  AuthMixin(
                    PostsMixin(
                      ActivitiesMixin(
                        EventsMixin(
                          UsersMixin(
                            TrainingMixin(
                              MessagingMixin(SubscriptionMixin(RacesMixin(MiscMixin(ApiBase)))),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  ),
) {}

export const api = new ApiService();
