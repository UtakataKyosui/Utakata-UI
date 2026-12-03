import { Effect, Schema } from 'effect';
import { Command, UiSchema } from 'effect/ui';
import { Html } from 'effect/ui/html';
import {
  canRetry,
  isFieldError,
  labels,
  type Operation,
  type Run,
  runRequest,
  views,
} from '../../packages/docs/recipes/effect/operations.js';
import { matchRequest } from '../../packages/react/src/index.js';

const Result = Schema.Union([
  Schema.Struct({
    status: Schema.Literal('success'),
    value: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    status: Schema.Literal('rejected'),
    reason: Schema.Literals(['ReservedName', 'SearchUnavailable']),
  }),
  Schema.Struct({ status: Schema.Literal('failed') }),
  Schema.Struct({ status: Schema.Literal('cancelled') }),
]);
const Model = Schema.Struct({
  value: Schema.String,
  requestId: Schema.Number,
  result: Schema.Union([
    Result,
    Schema.Struct({ status: Schema.Literals(['idle', 'pending']) }),
  ]),
});
const idle = { status: 'idle' } as const;
const Message = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Submitted: {},
  Cancelled: {},
  Retried: {},
  Completed: { requestId: Schema.Number, result: Result },
});

export function htmlRecipe(
  operation: Operation,
  run: Run,
  id: string,
  onSaved?: () => void,
) {
  const copy = labels.en;
  const Execute = Command.make(
    'Execute',
    {
      args: { value: Schema.String, requestId: Schema.Number },
      mode: 'switch',
    },
    ({ value, requestId }) =>
      Effect.map(runRequest(run, operation, value), (result) =>
        Message.Completed({ requestId, result }),
      ),
  );
  const NotifySaved = Command.make('NotifySaved', {}, () =>
    Effect.sync(() => onSaved?.()),
  );

  return Html.component({
    name: operation === 'save' ? 'SaveProfile' : 'SearchCities',
    model: Model,
    message: Message,
  }).make({
    init: () => ({ value: '', requestId: 0, result: idle }),
    update: {
      Changed: ($, { value }) => {
        if (operation === 'save') {
          return $.model.result.status === 'pending'
            ? $.model
            : $.evolve({ value, result: idle });
        }
        const requestId = $.model.requestId + 1;
        const input = value.trim();
        if (!input) {
          return $.evolve({ value, requestId, result: idle }).run(
            Command.interrupt(Execute),
          );
        }
        return $.evolve({
          value,
          requestId,
          result: { status: 'pending' },
        }).run(Execute.make({ value: input, requestId }));
      },
      Submitted($) {
        const value = $.model.value.trim();
        if (!value || $.model.result.status === 'pending') return $.model;
        const requestId = $.model.requestId + 1;
        return $.evolve({
          requestId,
          result: { status: 'pending' },
        }).run(Execute.make({ value, requestId }));
      },
      Cancelled($) {
        return $.model.result.status !== 'pending'
          ? $.model
          : $.evolve({
              requestId: $.model.requestId + 1,
              result: { status: 'cancelled' },
            }).run(Command.interrupt(Execute));
      },
      Retried($) {
        const value = $.model.value.trim();
        if (!value || !canRetry($.model.result)) return $.model;
        const requestId = $.model.requestId + 1;
        return $.evolve({
          requestId,
          result: { status: 'pending' },
        }).run(Execute.make({ value, requestId }));
      },
      Completed: ($, { requestId, result }) => {
        if (requestId !== $.model.requestId) return $.model;
        const updated = $.evolve({ result });
        return operation === 'save' && result.status === 'success' && onSaved
          ? updated.run(NotifySaved.make().pipe(Command.asNoop))
          : updated;
      },
    },
    view: (h, { value, result }) => {
      const display = matchRequest(result, views('en', operation));
      const pending = result.status === 'pending';
      const rejected = operation === 'save' && isFieldError(result);
      const field = h.div(
        h.label.attr('for', id).children(copy[operation].label),
        h.input
          .attr('id', id)
          .attr('type', operation === 'search' ? 'search' : 'text')
          .attr('required', operation === 'save' ? '' : undefined)
          .attr('readonly', operation === 'save' && pending ? '' : undefined)
          .attr('aria-invalid', rejected ? 'true' : undefined)
          .attr(
            'aria-describedby',
            rejected ? `${id}-hint ${id}-error` : `${id}-hint`,
          )
          .value(value)
          .on('input', ({ value }) => Message.Changed({ value })),
        h.p.attr('id', `${id}-hint`).children(copy[operation].hint),
        rejected
          ? h.p.attr('id', `${id}-error`).children(copy.errors.ReservedName)
          : null,
      );
      const cancel = h.button
        .attr('type', 'button')
        .attr('aria-disabled', pending ? undefined : 'true')
        .on('click', Message.Cancelled())
        .children(copy[operation].cancel);
      const status = h.p.attr('role', 'status').children(display.message);
      return operation === 'save'
        ? h.form
            .on('submit', Message.Submitted(), { preventDefault: 'always' })
            .children(
              field,
              h.button
                .attr('type', 'submit')
                .attr('aria-disabled', pending ? 'true' : undefined)
                .children(copy.save.submit),
              cancel,
              status,
            )
        : h.div(
            field,
            cancel,
            h.button
              .attr('type', 'button')
              .attr('aria-disabled', canRetry(result) ? undefined : 'true')
              .on('click', Message.Retried())
              .children(copy.search.retry),
            status,
            display.cities.length
              ? h.ul(...display.cities.map((city) => h.li(city)))
              : null,
          );
    },
  });
}
