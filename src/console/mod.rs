mod inspire;
mod reset_quotas;
mod sync_models;

use laravel::schedule::{self, Schedule};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();
    schedule.command("gateway:reset-quotas").daily();
    schedule.command("providers:sync-models").weekly();
}
